"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { submitGuess } from "@/lib/community/actions";

/** One price guess in euros per member; nobody sees the others' guesses. */
export default function GuessForm({ postId }: { postId: string }) {
  const t = useTranslations("community.price");
  const te = useTranslations("community.errors");
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const raw = String(new FormData(event.currentTarget).get("amount") ?? "")
          .replace(/\s/g, "")
          .replace(",", ".");
        const amount = Number(raw);
        if (!Number.isFinite(amount) || amount <= 0) {
          setError("invalid");
          return;
        }
        setError(null);
        startTransition(async () => {
          const result = await submitGuess({ postId, amount });
          if (!result.ok && result.error !== "exists") {
            setError(result.error);
            return;
          }
          router.refresh();
        });
      }}
      className="flex flex-col gap-3"
    >
      <label htmlFor={`guess-${postId}`} className="text-[15px] font-bold">
        {t("yourGuess")}
      </label>
      <div className="flex flex-wrap gap-2.5">
        <div className="flex h-[52px] min-w-0 flex-[1_1_180px] items-center border-2 border-ink bg-white">
          <span aria-hidden="true" className="pl-4 text-[18px] font-bold">
            €
          </span>
          <input
            id={`guess-${postId}`}
            name="amount"
            inputMode="decimal"
            required
            autoComplete="off"
            className="h-full min-w-0 flex-1 bg-transparent px-2 text-[18px] font-bold text-ink outline-offset-4"
          />
        </div>
        <button type="submit" disabled={pending} className="btn btn-primary h-[52px]">
          {pending ? t("sending") : t("submit")}
        </button>
      </div>
      <p className="text-[13px] leading-[1.45] text-ink-muted">{t("oneGuess")}</p>
      {error && (
        <p role="alert" className="text-[15px] font-bold">
          {te(error)}
        </p>
      )}
    </form>
  );
}
