import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { COMMUNITY } from "@/config/community";
import { formatPrice } from "@/lib/format";
import {
  PLACEHOLDER_NAME,
  communityOpenFor,
  getViewer,
} from "@/lib/community/access";
import {
  foundingSeatsLeft,
  syncCommunityCheckoutSession,
} from "@/lib/community/billing";
import { openMembershipPortal, signOutOfCommunity } from "@/lib/community/actions";
import { CheckoutForm, SignInForm } from "@/components/community/JoinForms";
import { YellowTag } from "@/components/site/blocks";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const ERRORS = ["consent", "unavailable", "error", "blocked"] as const;

/**
 * Joining in two steps: a sign-in link by e-mail, then Stripe Checkout.
 * Members who come back signed out sign in here too. Stripe sends the
 * buyer back to this page with ?session_id=…, which turns the membership
 * on right away (the webhook does the same a moment later).
 */
export default async function JoinPage({
  params,
  searchParams,
}: PageProps<"/[locale]/community/join">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const t = await getTranslations("community.join");
  const ts = await getTranslations("community.sales");

  let viewer = await getViewer();
  if (!communityOpenFor(viewer)) return redirect({ href: "/community", locale });

  const sessionId = typeof query.session_id === "string" ? query.session_id : null;
  let paid = false;
  if (sessionId && viewer.user && !viewer.isMember) {
    paid = await syncCommunityCheckoutSession(sessionId, viewer.user.id);
    if (paid) {
      return redirect({ href: "/community/profile?welcome=1", locale });
    }
  }
  viewer = await getViewer();
  if (viewer.isMember) {
    return redirect({
      href:
        viewer.profile && PLACEHOLDER_NAME.test(viewer.profile.display_name)
          ? "/community/profile?welcome=1"
          : "/community/feed",
      locale,
    });
  }

  const error = ERRORS.find((code) => code === query.error) ?? null;
  const membership = viewer.membership;
  const blocked = membership?.blocked === true;
  // Had a subscription that isn't running (unpaid, cancelled, ended).
  const lapsed =
    !blocked && !!membership?.stripe_subscription_id && !!membership.subscription_status;
  const unpaid = lapsed && ["past_due", "unpaid", "incomplete"].includes(membership!.subscription_status!);
  const seats = viewer.user
    ? await foundingSeatsLeft(viewer.user.id).catch(() => null)
    : await foundingSeatsLeft().catch(() => null);
  const founding = seats === null || seats > 0;
  const foundingPrice = formatPrice(locale, COMMUNITY.foundingPriceEur);
  const standardPrice = formatPrice(locale, COMMUNITY.standardPriceEur);

  return (
    <section className="container-page section-px pb-[clamp(48px,7vw,96px)] pt-[clamp(40px,6vw,80px)]">
      <div className="mx-auto flex max-w-[620px] flex-col gap-8">
        <div className="flex flex-col items-start gap-5">
          <YellowTag>{ts("label")}</YellowTag>
          <h1 className="text-[clamp(32px,5vw,52px)]">{t("title")}</h1>
        </div>

        {sessionId && !paid && viewer.user && (
          <p role="alert" className="border-l-4 border-brand pl-4 text-[17px] font-bold">
            {t("pending")}
          </p>
        )}
        {error && (
          <p role="alert" className="border-l-4 border-brand pl-4 text-[17px] font-bold">
            {t(`errors.${error}`)}
          </p>
        )}

        {!viewer.user ? (
          <div className="flex flex-col gap-4">
            <h2 className="text-[22px] leading-[1.2]">{t("stepEmail")}</h2>
            <p className="text-[17px] leading-[1.55] text-ink-soft">{t("emailText")}</p>
            <SignInForm label={t("sendLink")} />
          </div>
        ) : blocked ? (
          <p className="text-[17px] leading-[1.55]">{t("blocked")}</p>
        ) : unpaid ? (
          <div className="flex flex-col gap-5">
            <p className="text-[17px] leading-[1.55]">{t("unpaid")}</p>
            <form action={openMembershipPortal}>
              <input type="hidden" name="locale" value={locale} />
              <button type="submit" className="btn btn-primary h-[52px]">
                {t("fixPayment")}
              </button>
            </form>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3 border-2 border-ink p-[clamp(20px,3vw,28px)]">
              <p className="label-mono font-bold">
                {founding ? ts("founding") : ts("member")}
              </p>
              <p className="font-display text-[clamp(24px,3vw,32px)] font-bold leading-[1.1] tracking-[-0.02em]">
                {founding
                  ? ts("priceFounding", { price: foundingPrice })
                  : ts("priceStandard", { price: standardPrice })}
              </p>
              {founding && seats !== null && (
                <p className="text-[16px] font-bold">
                  {ts("seatsLeft", { count: seats, total: COMMUNITY.foundingSeats })}
                </p>
              )}
              <p className="text-[15px] leading-[1.5] text-ink-soft">
                {founding ? ts("then", { price: standardPrice }) : ts("cancelAnytime")}
              </p>
            </div>
            {lapsed && <p className="text-[16px] leading-[1.5]">{t("ended")}</p>}
            <CheckoutForm label={ts("join")} />
            <p className="text-[14px] leading-[1.5] text-ink-muted">
              {t("signedInAs", { email: viewer.user.email ?? "" })}
            </p>
          </div>
        )}

        {viewer.user && (
          <form action={signOutOfCommunity}>
            <input type="hidden" name="locale" value={locale} />
            <button
              type="submit"
              className="min-h-11 cursor-pointer text-[14px] font-bold underline underline-offset-4"
            >
              {t("signOut")}
            </button>
          </form>
        )}
        <p className="text-[14px] text-ink-muted">
          <Link href="/community" className="font-bold text-ink link-action">
            {t("back")}
          </Link>
        </p>
      </div>
    </section>
  );
}
