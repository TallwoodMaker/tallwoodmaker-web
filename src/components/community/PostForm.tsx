"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { createMemberPost } from "@/lib/community/actions";
import type { MemberPostType, Room } from "@/config/community";
import FilePicker from "./FilePicker";
import { useUploads } from "./uploads";

const FIELD =
  "w-full border-2 border-ink bg-white px-4 py-3 text-[16px] text-ink placeholder:text-ink-muted";

/**
 * A member's own post: a build with photos (Members' builds) or a request
 * for Tom to look at a drawing, cut list or quote (Look at this).
 */
export default function PostForm({
  type,
  defaultRoom,
  requestsLeft,
}: {
  type: MemberPostType;
  defaultRoom: Room;
  /** Look at this only: requests still free this month. */
  requestsLeft?: number;
}) {
  const t = useTranslations("community.form");
  const te = useTranslations("community.errors");
  const tc = useTranslations("community");
  const locale = useLocale();
  const router = useRouter();
  const lookAtThis = type === "look_at_this";
  const uploads = useUploads(lookAtThis);
  const [room, setRoom] = useState<Room>(defaultRoom);
  const [visibility, setVisibility] = useState<"members" | "private">("members");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const blocked = lookAtThis && requestsLeft !== undefined && requestsLeft <= 0;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const uploaded = await uploads.upload();
      if (!uploaded) return;
      const result = await createMemberPost({
        type,
        room,
        title: String(data.get("title") ?? ""),
        body: String(data.get("body") ?? ""),
        visibility,
        uploads: uploaded,
        locale,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/community/post/${result.id}`);
    });
  }

  if (blocked) {
    return (
      <p className="border-l-4 border-brand pl-4 text-[17px] font-bold">
        {te("limitMonth")}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <label className="flex flex-col gap-2">
        <span className="text-[15px] font-bold">{t("title")}</span>
        <input
          name="title"
          required
          minLength={3}
          maxLength={160}
          className={`${FIELD} h-[52px] py-0`}
          placeholder={lookAtThis ? t("titleHintLook") : t("titleHintBuild")}
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-[15px] font-bold">
          {lookAtThis ? t("bodyLook") : t("bodyBuild")}
        </span>
        <textarea
          name="body"
          rows={6}
          required={lookAtThis}
          minLength={lookAtThis ? 10 : undefined}
          maxLength={8000}
          className={`${FIELD} min-h-[150px] leading-[1.5]`}
        />
        <span className="text-[13px] text-ink-muted">{t("ownLanguage")}</span>
      </label>

      <FilePicker
        uploads={uploads}
        allowPdf={lookAtThis}
        label={lookAtThis ? t("files") : t("photos")}
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[15px] font-bold">{t("room")}</legend>
        <div className="grid grid-cols-2 gap-0">
          {(["home", "shop"] as const).map((value) => (
            <label
              key={value}
              className={`flex min-h-[52px] cursor-pointer items-center justify-center border-2 border-ink px-3 text-center text-[15px] font-bold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                value === "shop" ? "-ml-0.5" : ""
              } ${room === value ? "bg-ink text-white" : "bg-white text-ink"}`}
            >
              <input
                type="radio"
                name="room"
                value={value}
                checked={room === value}
                onChange={() => setRoom(value)}
                className="sr-only"
              />
              {tc(`rooms.${value}`)}
            </label>
          ))}
        </div>
      </fieldset>

      {lookAtThis && (
        <fieldset className="flex flex-col">
          <legend className="mb-2 text-[15px] font-bold">{t("who")}</legend>
          {(["members", "private"] as const).map((value) => (
            <label
              key={value}
              className="flex min-h-12 cursor-pointer items-center gap-3 text-[16px]"
            >
              <input
                type="radio"
                name="visibility"
                value={value}
                checked={visibility === value}
                onChange={() => setVisibility(value)}
                className="h-5 w-5 flex-none cursor-pointer accent-ink"
              />
              {t(`visibility.${value}`)}
            </label>
          ))}
        </fieldset>
      )}

      {lookAtThis && requestsLeft !== undefined && (
        <p className="text-[14px] leading-[1.45] text-ink-muted">
          {t("requestsLeft", { count: requestsLeft })}
        </p>
      )}

      {error && (
        <p role="alert" className="text-[15px] font-bold">
          {te(error)}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary h-[52px] w-full sm:w-auto sm:self-start"
      >
        {pending ? t("sending") : lookAtThis ? t("submitLook") : t("submitBuild")}
      </button>
    </form>
  );
}
