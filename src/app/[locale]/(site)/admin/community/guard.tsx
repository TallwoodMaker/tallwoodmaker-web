import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { getViewer } from "@/lib/community/access";
import SignInForm from "../premium-content/SignInForm";

type Tom = NonNullable<Awaited<ReturnType<typeof getViewer>>["user"]>;

/**
 * Gate of the community admin pages: the owner (ADMIN_EMAIL) gets in,
 * everyone else gets the sign-in or a "not authorized" screen. Works
 * while COMMUNITY_OPEN is off too, so content can be prepared before
 * the opening.
 */
export async function adminGate(): Promise<
  { ok: true; user: Tom } | { ok: false; screen: ReactNode }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return {
      ok: false,
      screen: (
        <section className="container-page section-px flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
          <h1 className="text-2xl font-bold">Admin sign-in</h1>
          <SignInForm />
        </section>
      ),
    };
  }
  if (!isAdmin(user.email)) {
    return {
      ok: false,
      screen: (
        <section className="container-page section-px flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
          <h1 className="text-2xl font-bold">Not authorized</h1>
          <p className="text-ink-muted">{user.email} doesn&apos;t have access to this page.</p>
        </section>
      ),
    };
  }
  // Creates the owner's membership and "Tom" profile on the first visit.
  const viewer = await getViewer();
  if (!viewer.isAdmin || !viewer.user) {
    return {
      ok: false,
      screen: (
        <section className="container-page section-px py-16">
          <h1 className="text-2xl font-bold">Community tables are missing</h1>
          <p className="mt-3 max-w-[560px] text-ink-soft">
            Run the migration supabase/migrations/20261219120000_community.sql first.
          </p>
        </section>
      ),
    };
  }
  return { ok: true, user: viewer.user };
}

export function AdminFrame({
  title,
  children,
  back = true,
}: {
  title: string;
  children: ReactNode;
  back?: boolean;
}) {
  return (
    <section className="container-page section-px pb-24 pt-[clamp(24px,4vw,48px)]">
      <div className="mx-auto flex max-w-[860px] flex-col gap-8">
        <nav className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] font-bold">
          {back && (
            <Link href="/admin/community" className="inline-flex min-h-11 items-center underline underline-offset-4">
              ← Community admin
            </Link>
          )}
          <Link href="/admin/community/new" className="inline-flex min-h-11 items-center underline underline-offset-4">
            New post
          </Link>
          <Link href="/admin/community/members" className="inline-flex min-h-11 items-center underline underline-offset-4">
            Members
          </Link>
          <Link href="/community/feed" className="inline-flex min-h-11 items-center underline underline-offset-4">
            Members&apos; feed
          </Link>
          <Link href="/admin/leads" className="inline-flex min-h-11 items-center underline underline-offset-4">
            Leads
          </Link>
        </nav>
        <h1 className="text-[clamp(28px,4.4vw,40px)] leading-[1.1]">{title}</h1>
        {children}
      </div>
    </section>
  );
}

export function Panel({
  title,
  note,
  children,
}: {
  title: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 border-t-2 border-ink pt-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-[22px] leading-[1.2]">{title}</h2>
        {note && <p className="text-[14px] leading-[1.45] text-ink-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}
