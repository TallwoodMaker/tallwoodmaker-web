import type { Metadata } from "next";
import { AdminFrame, adminGate } from "../guard";
import { NewPostForm } from "../forms";

export const metadata: Metadata = {
  title: "New community post",
  robots: { index: false, follow: false },
};

/** Tom's "New post" form (zadanie-5, parts 3 and 11). Made for the phone. */
export default async function NewCommunityPostPage() {
  const gate = await adminGate();
  if (!gate.ok) return gate.screen;
  // The coming month once this one is two thirds through.
  const now = new Date();
  const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + (now.getUTCDate() > 20 ? 1 : 0), 1));
  const month = `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, "0")}`;
  return (
    <AdminFrame title="New post">
      <NewPostForm defaultMonth={month} />
    </AdminFrame>
  );
}
