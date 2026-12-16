import { useLocale, useTranslations } from "next-intl";
import { AI_PRESALE } from "@/config/aiPresale";
import { formatLongDate } from "@/lib/format";
import { Link } from "@/i18n/navigation";
import { LAUNCH_WAITLISTS, type LaunchWaitlist } from "@/config/launchWaitlists";

/**
 * Card for a course opening in 2027: name, one line, when it opens and a
 * link to its waitlist page. Texts come from the course's own message
 * namespace (ai.*, zero.*). Used in the "Coming in 2027" strip on the
 * homepage and on the two path pages.
 */
export function CourseTeaserCard({ course }: { course: LaunchWaitlist["key"] }) {
  const t = useTranslations(course);
  const tf = useTranslations("waitlistForm");
  // Only the AI course's label names a date; the other one ignores it.
  const deliveryBy = formatLongDate(useLocale(), AI_PRESALE.deliveryBy);

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-2xl border-[1.5px] border-ink bg-white p-[clamp(24px,4vw,32px)]">
      <span className="self-start rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-semibold text-brand">
        {t("opens", { deliveryBy })}
      </span>
      <h3 className="text-[clamp(22px,2.6vw,28px)] font-bold leading-[1.1]">
        {t("name")}
      </h3>
      <p className="text-[16px] leading-[1.55] text-ink-soft">{t("teaser")}</p>
      <Link
        href={LAUNCH_WAITLISTS[course].page}
        className="mt-auto inline-flex min-h-11 items-center self-start text-[16px] font-semibold underline-offset-4 hover:underline"
      >
        {tf("submit")} →
      </Link>
    </div>
  );
}

/** "Coming in 2027" strip: one card per course, in the given order. */
export default function ComingCourses({
  courses,
}: {
  courses: LaunchWaitlist["key"][];
}) {
  const t = useTranslations("home.coming");

  return (
    <section className="container-page section-px flex flex-col gap-8 pb-[clamp(56px,8vw,88px)]">
      <h2 className="text-[clamp(26px,3vw,38px)] font-bold tracking-[-0.03em]">
        {t("title")}
      </h2>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {courses.map((course) => (
          <CourseTeaserCard key={course} course={course} />
        ))}
      </div>
    </section>
  );
}
