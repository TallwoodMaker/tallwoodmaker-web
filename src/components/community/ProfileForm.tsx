"use client";

import { useMemo, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { updateProfile } from "@/lib/community/actions";
import type { Room } from "@/config/community";

const FIELD =
  "h-[52px] w-full border-2 border-ink bg-white px-4 text-[16px] text-ink";

// ISO 3166-1 alpha-2; names come from the browser in the reader's language.
const COUNTRIES =
  "AD AE AL AM AR AT AU AZ BA BE BG BR BY CA CH CL CN CO CR CY CZ DE DK DO EC EE EG ES FI FR GB GE GR GT HR HU ID IE IL IN IS IT JP KR KZ LI LT LU LV MA MC MD ME MK MT MX MY NL NO NZ PA PE PH PL PT PY RO RS SA SE SG SI SK SM TH TR UA US UY VE VN ZA".split(
    " "
  );

export default function ProfileForm({
  displayName,
  country,
  room,
  notifyComments,
  first,
}: {
  displayName: string;
  country: string | null;
  room: Room;
  notifyComments: boolean;
  /** First visit: the name is still the placeholder. */
  first: boolean;
}) {
  const t = useTranslations("community.profile");
  const tf = useTranslations("community");
  const te = useTranslations("community.errors");
  const locale = useLocale();
  const router = useRouter();
  const [state, setState] = useState<"idle" | "saved" | string>("idle");
  const [pending, startTransition] = useTransition();
  const countries = useMemo(() => {
    let names: Intl.DisplayNames | null = null;
    try {
      names = new Intl.DisplayNames([locale], { type: "region" });
    } catch {
      names = null;
    }
    return COUNTRIES.map((code) => ({ code, name: names?.of(code) ?? code })).sort(
      (a, b) => a.name.localeCompare(b.name, locale)
    );
  }, [locale]);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setState("idle");
        startTransition(async () => {
          const result = await updateProfile({
            displayName: String(data.get("displayName") ?? ""),
            country: String(data.get("country") ?? ""),
            room: String(data.get("room") ?? ""),
            notifyComments: data.get("notifyComments") === "on",
            locale,
          });
          if (!result.ok) {
            setState(result.error);
            return;
          }
          if (first) router.push("/community/feed");
          else {
            setState("saved");
            router.refresh();
          }
        });
      }}
      className="flex flex-col gap-6"
    >
      <label className="flex flex-col gap-2 text-[15px] font-bold">
        {t("name")}
        <input
          name="displayName"
          required
          minLength={2}
          maxLength={40}
          defaultValue={first ? "" : displayName}
          autoComplete="nickname"
          className={`${FIELD} font-normal`}
        />
        <span className="text-[13px] font-normal text-ink-muted">{t("nameHint")}</span>
      </label>
      <label className="flex flex-col gap-2 text-[15px] font-bold">
        {t("country")}
        <select
          name="country"
          defaultValue={country ?? ""}
          className={`${FIELD} font-normal`}
        >
          <option value="">{t("countryNone")}</option>
          {countries.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="flex flex-col">
        <legend className="mb-2 text-[15px] font-bold">{t("room")}</legend>
        {(["home", "shop"] as const).map((value) => (
          <label key={value} className="flex min-h-12 cursor-pointer items-center gap-3 text-[16px]">
            <input
              type="radio"
              name="room"
              value={value}
              defaultChecked={room === value}
              className="h-5 w-5 flex-none cursor-pointer accent-ink"
            />
            {tf(`rooms.${value}`)}
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-2 text-[15px] font-bold">{t("emails")}</legend>
        <label className="flex min-h-12 cursor-pointer items-start gap-3 text-[16px] leading-[1.45]">
          <input
            type="checkbox"
            name="notifyComments"
            defaultChecked={notifyComments}
            className="mt-0.5 h-5 w-5 flex-none cursor-pointer accent-ink"
          />
          {t("notifyComments")}
        </label>
        <p className="text-[13px] leading-[1.45] text-ink-muted">{t("emailsHint")}</p>
      </fieldset>
      {state !== "idle" && (
        <p role={state === "saved" ? "status" : "alert"} className="text-[15px] font-bold">
          {state === "saved" ? t("saved") : te(state)}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary h-[52px] w-full sm:w-auto sm:self-start"
      >
        {pending ? t("saving") : first ? t("saveFirst") : t("save")}
      </button>
    </form>
  );
}
