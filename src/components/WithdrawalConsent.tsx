"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/**
 * The required checkbox in front of every checkout of digital products
 * (cart, the "New subscriber price" offer, the AI toolkit): the buyer
 * agrees that the download starts immediately and that the 14-day right of
 * withdrawal is lost, and accepts the Terms. Posted as
 * withdrawalConsent=true; each checkout action re-checks it on the server
 * and stores it with the order (src/lib/withdrawalConsent.ts).
 */
export default function WithdrawalConsent({
  className = "",
}: {
  className?: string;
}) {
  const t = useTranslations("cart");

  return (
    <label
      className={`flex cursor-pointer items-start gap-2 text-[12px] leading-[1.5] text-ink-muted ${className}`}
    >
      <input
        type="checkbox"
        name="withdrawalConsent"
        value="true"
        required
        className="mt-0.5 cursor-pointer"
      />
      <span>
        {t("withdrawal")}{" "}
        {t.rich("termsAgree", {
          terms: (chunks) => (
            <Link href="/terms" target="_blank" className="underline">
              {chunks}
            </Link>
          ),
        })}
      </span>
    </label>
  );
}
