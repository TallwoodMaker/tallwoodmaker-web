import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { COMMUNITY } from "@/config/community";
import { AdminFrame, adminGate } from "../guard";
import { AdminButton } from "../forms";

export const metadata: Metadata = {
  title: "Community members",
  robots: { index: false, follow: false },
};

type Member = {
  user_id: string;
  email: string;
  role: string;
  subscription_status: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  founding: boolean;
  blocked: boolean;
  created_at: string;
};

const day = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Europe/Bratislava",
      })
    : "—";

export default async function CommunityMembersPage() {
  const gate = await adminGate();
  if (!gate.ok) return gate.screen;
  const admin = createAdminClient();
  const [{ data: members }, { data: profiles }] = await Promise.all([
    admin
      .from("community_memberships")
      .select(
        "user_id, email, role, subscription_status, current_period_end, cancel_at_period_end, founding, blocked, created_at"
      )
      .order("created_at", { ascending: false })
      .returns<Member[]>(),
    admin.from("community_profiles").select("user_id, display_name, country, room"),
  ]);
  const names = new Map((profiles ?? []).map((profile) => [profile.user_id, profile]));
  const list = (members ?? []).filter((member) => member.role !== "admin");
  const paying = list.filter(
    (member) => !member.blocked && ["active", "trialing"].includes(member.subscription_status ?? "")
  );
  const founding = list.filter((member) => member.founding).length;

  return (
    <AdminFrame title="Members">
      <p className="text-[17px]">
        <strong>{paying.length}</strong> paying now · <strong>{founding}</strong> of{" "}
        {COMMUNITY.foundingSeats} founding seats taken · {list.length} accounts in all
      </p>
      {list.length === 0 ? (
        <p className="text-[15px] text-ink-muted">No members yet.</p>
      ) : (
        <ul className="flex flex-col border-t-2 border-ink">
          {list.map((member) => {
            const profile = names.get(member.user_id);
            return (
              <li key={member.user_id} className="flex flex-col gap-2 border-b border-ink py-4">
                <p className="break-words text-[17px] font-bold">
                  {profile ? (
                    <Link href={`/community/member/${member.user_id}`} className="underline underline-offset-4">
                      {profile.display_name}
                    </Link>
                  ) : (
                    "—"
                  )}{" "}
                  <span className="font-normal text-ink-soft">{member.email}</span>
                </p>
                <p className="label-mono">
                  {member.blocked ? "BLOCKED" : (member.subscription_status ?? "no subscription")}
                  {member.founding ? " · FOUNDING €6" : " · €9"}
                  {profile?.country ? ` · ${profile.country}` : ""}
                  {profile?.room ? ` · ${profile.room}` : ""}
                  {" · joined "}
                  {day(member.created_at)}
                  {member.current_period_end
                    ? ` · ${member.cancel_at_period_end ? "ends" : "renews"} ${day(member.current_period_end)}`
                    : ""}
                </p>
                <div>
                  {member.blocked ? (
                    <AdminButton
                      action={{ kind: "block", id: member.user_id, value: false }}
                      label="Unblock"
                      confirm="Unblock? They can subscribe again."
                    />
                  ) : (
                    <AdminButton
                      action={{ kind: "block", id: member.user_id, value: true }}
                      label="Block member"
                      confirm="Block and end their subscription now?"
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </AdminFrame>
  );
}
