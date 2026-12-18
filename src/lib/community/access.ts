import "server-only";
import { cache } from "react";
import type { User } from "@supabase/supabase-js";
import { redirect } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdmin } from "@/lib/admin";
import { COMMUNITY_OPEN } from "@/lib/config";
import type { Profile } from "./types";

export type Membership = {
  user_id: string;
  email: string;
  role: "member" | "admin";
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  founding: boolean;
  blocked: boolean;
  welcome_sent_at: string | null;
  created_at: string;
};

const ACTIVE = new Set(["active", "trialing"]);
/** Same slack as community_is_member() in the database. */
const GRACE_MS = 2 * 24 * 60 * 60 * 1000;

/** Mirrors community_is_member() (supabase/migrations/…_community.sql). */
export function isActiveMembership(m: Membership | null): boolean {
  if (!m || m.blocked) return false;
  if (m.role === "admin") return true;
  if (!m.subscription_status || !ACTIVE.has(m.subscription_status)) return false;
  if (!m.current_period_end) return true;
  return new Date(m.current_period_end).getTime() + GRACE_MS > Date.now();
}

export type Viewer = {
  user: User | null;
  membership: Membership | null;
  profile: Profile | null;
  isAdmin: boolean;
  /** May read and write in the members' area right now. */
  isMember: boolean;
};

/** A neutral first name until the member picks their own. */
export function placeholderName(): string {
  return `Member ${Math.floor(1000 + Math.random() * 9000)}`;
}
export const PLACEHOLDER_NAME = /^Member \d{4}$/;

/**
 * Makes sure the person has a profile row (posts and comments hang off it).
 * Never overwrites an existing one.
 */
export async function ensureProfile(
  userId: string,
  defaults: Partial<Pick<Profile, "display_name" | "room" | "is_tom" | "locale">> = {}
): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from("community_profiles").upsert(
    {
      user_id: userId,
      display_name: defaults.display_name ?? placeholderName(),
      room: defaults.room ?? "home",
      is_tom: defaults.is_tom ?? false,
      locale: defaults.locale ?? null,
    },
    { onConflict: "user_id", ignoreDuplicates: true }
  );
  if (error) throw error;
}

/**
 * Who is looking at the page. One lookup per request (React cache). The
 * site owner (ADMIN_EMAIL) gets an 'admin' membership and the "Tom"
 * profile on the first visit, with no subscription.
 */
export const getViewer = cache(async (): Promise<Viewer> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return { user: null, membership: null, profile: null, isAdmin: false, isMember: false };
  }

  const admin = createAdminClient();
  const owner = isAdmin(user.email);
  let { data: membership } = await admin
    .from("community_memberships")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle<Membership>();

  if (owner && membership?.role !== "admin") {
    const { data } = await admin
      .from("community_memberships")
      .upsert(
        { user_id: user.id, email: user.email, role: "admin" },
        { onConflict: "user_id" }
      )
      .select("*")
      .single<Membership>();
    membership = data;
    await ensureProfile(user.id, { display_name: "Tom", room: "shop", is_tom: true });
    await admin
      .from("community_profiles")
      .update({ is_tom: true })
      .eq("user_id", user.id);
  }

  const { data: profile } = await admin
    .from("community_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle<Profile>();

  const active = isActiveMembership(membership ?? null);
  return {
    user,
    membership: membership ?? null,
    profile: profile ?? null,
    isAdmin: owner && active,
    // While the community is closed only the owner gets in.
    isMember: active && !!profile && (COMMUNITY_OPEN || owner),
  };
});

/** Is the members' area reachable for this viewer at all? */
export function communityOpenFor(viewer: Viewer): boolean {
  return COMMUNITY_OPEN || viewer.isAdmin;
}

/**
 * For members' pages: anyone who isn't an active member is sent to the
 * sign-in / join page (or to the waitlist page while closed).
 */
export async function requireMember(locale: string): Promise<
  Viewer & { user: User; profile: Profile; membership: Membership }
> {
  const viewer = await getViewer();
  if (!communityOpenFor(viewer)) {
    return redirect({ href: "/community", locale });
  }
  if (!viewer.isMember || !viewer.user || !viewer.profile || !viewer.membership) {
    return redirect({ href: "/community/join", locale });
  }
  return viewer as Viewer & { user: User; profile: Profile; membership: Membership };
}

/** For server actions: the active member, or null. */
export async function getMember() {
  const viewer = await getViewer();
  if (!viewer.isMember || !viewer.user || !viewer.profile || !viewer.membership) {
    return null;
  }
  return viewer as Viewer & { user: User; profile: Profile; membership: Membership };
}

/** For admin pages and actions: the owner, or null. */
export async function getAdmin() {
  const member = await getMember();
  return member?.isAdmin ? member : null;
}
