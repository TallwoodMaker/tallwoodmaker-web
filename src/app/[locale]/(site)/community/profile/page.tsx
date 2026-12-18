import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { COMMUNITY } from "@/config/community";
import { formatLongDate, formatPrice } from "@/lib/format";
import { PLACEHOLDER_NAME, requireMember } from "@/lib/community/access";
import {
  deleteMyAccount,
  openMembershipPortal,
  signOutOfCommunity,
} from "@/lib/community/actions";
import { MemberPage } from "@/components/community/parts";
import ProfileForm from "@/components/community/ProfileForm";
import { countryOptions } from "@/lib/community/countries";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * The member's own settings: name, country, room, the one optional
 * e-mail, "Manage membership" (Stripe's customer portal, where they can
 * cancel anytime) and deleting the account with everything they wrote.
 */
export default async function ProfilePage({
  params,
  searchParams,
}: PageProps<"/[locale]/community/profile">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireMember(locale);
  const query = await searchParams;
  const t = await getTranslations("community.profile");
  const { profile, membership } = viewer;
  const first = PLACEHOLDER_NAME.test(profile.display_name);
  const error = query.error === "portal" || query.error === "delete" ? query.error : null;
  const price = formatPrice(
    locale,
    membership.founding ? COMMUNITY.foundingPriceEur : COMMUNITY.standardPriceEur
  );

  return (
    <MemberPage current="profile">
      <h1 className="mb-3 text-[clamp(28px,4.4vw,44px)] leading-[1.1]">
        {first ? t("welcomeTitle") : t("title")}
      </h1>
      {first && (
        <p className="mb-8 max-w-[620px] text-[17px] leading-[1.55] text-ink-soft">
          {t("welcomeText")}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-6 border-l-4 border-brand pl-4 text-[16px] font-bold">
          {t(`errors.${error}`)}
        </p>
      )}

      <div className="mt-6">
        <ProfileForm
          displayName={profile.display_name}
          country={profile.country}
          countries={countryOptions(locale)}
          room={profile.room}
          notifyComments={profile.notify_comments === true}
          first={first}
        />
      </div>

      {!first && (
        <>
          <section className="mt-12 flex flex-col gap-4 border-t-2 border-ink pt-6">
            <h2 className="text-[24px] leading-[1.15]">{t("membership")}</h2>
            {membership.stripe_customer_id ? (
              <>
                <p className="text-[17px] leading-[1.55]">
                  {membership.founding
                    ? t("planFounding", { price })
                    : t("planStandard", { price })}
                  {membership.current_period_end && (
                    <>
                      <br />
                      <span className="text-ink-soft">
                        {membership.cancel_at_period_end
                          ? t("endsOn", {
                              date: formatLongDate(locale, membership.current_period_end),
                            })
                          : t("renewsOn", {
                              date: formatLongDate(locale, membership.current_period_end),
                            })}
                      </span>
                    </>
                  )}
                </p>
                <form action={openMembershipPortal}>
                  <input type="hidden" name="locale" value={locale} />
                  <button type="submit" className="btn btn-secondary h-[52px] w-full sm:w-auto">
                    {t("manage")}
                  </button>
                </form>
                <p className="text-[14px] leading-[1.5] text-ink-muted">{t("manageHint")}</p>
              </>
            ) : (
              <p className="text-[16px] text-ink-soft">{t("noSubscription")}</p>
            )}
          </section>

          <section className="mt-12 flex flex-col items-start gap-1 border-t-2 border-ink pt-6">
            <Link
              href={`/community/member/${viewer.user.id}`}
              className="inline-flex min-h-11 items-center text-[16px] font-bold link-action"
            >
              {t("myPosts")}
            </Link>
            <Link
              href="/community/rules"
              className="inline-flex min-h-11 items-center text-[16px] font-bold link-action"
            >
              {t("rules")}
            </Link>
            {viewer.isAdmin && (
              <Link
                href="/admin/community"
                className="inline-flex min-h-11 items-center text-[16px] font-bold link-action"
              >
                Admin
              </Link>
            )}
            <form action={signOutOfCommunity}>
              <input type="hidden" name="locale" value={locale} />
              <button
                type="submit"
                className="min-h-11 cursor-pointer text-[16px] font-bold underline underline-offset-4"
              >
                {t("signOut")}
              </button>
            </form>
            <p className="text-[14px] text-ink-muted">{viewer.user.email}</p>
          </section>

          {!viewer.isAdmin && (
            <section className="mt-12 border-t-2 border-ink pt-2">
              <details>
                <summary className="flex min-h-12 cursor-pointer items-center text-[16px] font-bold">
                  {t("deleteTitle")}
                </summary>
                <form action={deleteMyAccount} className="flex flex-col gap-4 pb-4 pt-2">
                  <input type="hidden" name="locale" value={locale} />
                  <p className="max-w-[620px] text-[16px] leading-[1.55]">{t("deleteText")}</p>
                  <label className="flex flex-col gap-2 text-[15px] font-bold">
                    {t("deleteConfirm", { word: "DELETE" })}
                    <input
                      name="confirm"
                      required
                      pattern="DELETE"
                      autoComplete="off"
                      autoCapitalize="characters"
                      className="h-[52px] w-full max-w-[320px] border-2 border-ink bg-white px-4 text-[16px] font-normal"
                    />
                  </label>
                  <button type="submit" className="btn btn-primary h-[52px] w-full sm:w-auto sm:self-start">
                    {t("deleteButton")}
                  </button>
                </form>
              </details>
            </section>
          )}
        </>
      )}
    </MemberPage>
  );
}
