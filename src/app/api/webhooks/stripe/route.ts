import { headers } from "next/headers";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { fulfillToolkitOrder } from "@/lib/toolkitOrder";
import { fulfillPresaleOrder } from "@/lib/presaleOrder";
import { sendOrderEmail } from "@/lib/email/orderEmail";
import {
  upsertSubscriber,
  updateSubscriberByStripeCustomerId,
} from "@/lib/subscribers";
import {
  isCommunitySubscription,
  syncCommunitySubscription,
} from "@/lib/community/billing";

// Billing periods live on subscription items (not the subscription itself)
// as of the current Stripe API version — see node_modules/stripe's
// SubscriptionItems types.
function periodEnd(subscription: Stripe.Subscription): string | null {
  const seconds = subscription.items.data[0]?.current_period_end;
  return seconds ? new Date(seconds * 1000).toISOString() : null;
}

export async function POST(request: Request) {
  const body = await request.text();
  const signature = (await headers()).get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    return NextResponse.json(
      { error: `Invalid signature: ${(err as Error).message}` },
      { status: 400 }
    );
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;

      // One-time orders. AI course pre-sale: the buyer is marked as a
      // founding member and gets its own confirmation email. AI toolkit:
      // credit code + its own confirmation email. Any other shop order:
      // the order confirmation email. A failure answers 500, so Stripe
      // delivers the event again later.
      if (session.mode === "payment") {
        try {
          const handled =
            (await fulfillPresaleOrder(session)) ||
            !!(await fulfillToolkitOrder(session));
          if (!handled && !(await sendOrderEmail(session))) {
            throw new Error(`Order email not sent for ${session.id}`);
          }
        } catch (error) {
          console.error("Order handling failed:", error);
          return NextResponse.json(
            { error: "Order handling failed" },
            { status: 500 }
          );
        }
        break;
      }

      const email =
        session.customer_details?.email ?? session.metadata?.email ?? null;
      const customerId =
        typeof session.customer === "string"
          ? session.customer
          : session.customer?.id;
      const subscriptionId =
        typeof session.subscription === "string"
          ? session.subscription
          : session.subscription?.id;

      // Community membership: its own table, never the Premium one.
      if (session.metadata?.kind === "community") {
        if (subscriptionId) {
          await syncCommunitySubscription(
            await stripe.subscriptions.retrieve(subscriptionId)
          );
        }
        break;
      }

      if (email && customerId && subscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(
          subscriptionId
        );
        await upsertSubscriber(email, {
          stripe_customer_id: customerId,
          subscription_status: subscription.status,
          subscription_current_period_end: periodEnd(subscription),
        });
      }
      break;
    }

    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      if (isCommunitySubscription(subscription)) {
        // Events can arrive out of order: write what Stripe says now.
        await syncCommunitySubscription(
          await stripe.subscriptions.retrieve(subscription.id)
        );
        break;
      }
      const customerId =
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer.id;

      await updateSubscriberByStripeCustomerId(customerId, {
        subscription_status: subscription.status,
        subscription_current_period_end: periodEnd(subscription),
      });
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
