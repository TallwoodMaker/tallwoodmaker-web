"use client";

import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import type { PostType } from "@/config/community";
import {
  addPartnerCode,
  answerLookAtThis,
  createAdminPost,
  deletePartnerCode,
  refreshVideo,
  resolveReport,
  retryVideoCaptions,
  revealPrice,
  setBlocked,
  setHidden,
  setLookAtThisLimit,
  setPartnerCodeActive,
  setShowPublic,
  updateAdminPost,
  type AdminResult,
} from "@/lib/community/adminActions";
import { deleteMyBuild, deleteMyComment, deleteMyPost } from "@/lib/community/actions";
import FilePicker from "@/components/community/FilePicker";
import { useUploads } from "@/components/community/uploads";
import VideoUpload from "./VideoUpload";

const FIELD =
  "w-full border-2 border-ink bg-white px-4 text-[16px] text-ink placeholder:text-ink-muted";
const INPUT = `${FIELD} h-[52px]`;
const AREA = `${FIELD} py-3 leading-[1.5]`;
const LABEL = "flex flex-col gap-2 text-[15px] font-bold";

const TYPES: { value: PostType; label: string; hint: string }[] = [
  { value: "from_the_job", label: "From the job", hint: "Raw phone video from a job." },
  { value: "build_of_the_month", label: "Build of the month", hint: "One piece, plan, cut list, deadline." },
  { value: "price_this_job", label: "Price this job", hint: "Members guess; you reveal later." },
  { value: "what_went_wrong", label: "What went wrong", hint: "A mistake and what it cost." },
];

function Message({ result }: { result: AdminResult | null }) {
  if (!result) return null;
  return (
    <p role={result.ok ? "status" : "alert"} className="text-[15px] font-bold">
      {result.ok ? "Saved." : result.error}
    </p>
  );
}

function Segments<T extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-[15px] font-bold">{legend}</legend>
      <div className="flex flex-wrap">
        {options.map((option) => (
          <label
            key={option.value}
            className={`-mb-0.5 -mr-0.5 flex min-h-[52px] flex-1 cursor-pointer items-center justify-center whitespace-nowrap border-2 border-ink px-3 text-center text-[14px] font-bold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${value === option.value ? "bg-ink text-white" : "bg-white text-ink"}`}
          >
            <input
              type="radio"
              className="sr-only"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const ROOMS = [
  { value: "both" as const, label: "Both rooms" },
  { value: "home" as const, label: "Home" },
  { value: "shop" as const, label: "Shop" },
];

function endOfMonth(month: string): string {
  const [year, m] = month.split("-").map(Number);
  if (!year || !m) return "";
  const last = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return `${month}-${String(last).padStart(2, "0")}`;
}

/** "New post": pick the type, fill in that type's fields, publish. */
export function NewPostForm({ defaultMonth }: { defaultMonth: string }) {
  const router = useRouter();
  const [type, setType] = useState<PostType>("from_the_job");
  const [room, setRoom] = useState<"home" | "shop" | "both">("both");
  const [title, setTitle] = useState("");
  const [month, setMonth] = useState(defaultMonth);
  const [deadline, setDeadline] = useState(endOfMonth(defaultMonth));
  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoBusy, setVideoBusy] = useState(false);
  const [result, setResult] = useState<AdminResult | null>(null);
  const [pending, startTransition] = useTransition();
  const photos = useUploads(false);
  const plan = useUploads(true, { pdfOnly: true, max: 1 });
  const cutlist = useUploads(true, { pdfOnly: true, max: 1 });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const text = (name: string) => String(data.get(name) ?? "");
        setResult(null);
        startTransition(async () => {
          const [photoFiles, planFiles, cutlistFiles] = [
            await photos.upload(),
            type === "build_of_the_month" ? await plan.upload() : [],
            type === "build_of_the_month" ? await cutlist.upload() : [],
          ];
          if (!photoFiles || !planFiles || !cutlistFiles) {
            setResult({ ok: false, error: "A file did not upload. Try again." });
            return;
          }
          const saved = await createAdminPost({
            type,
            room,
            title,
            body: text("body"),
            videoId: videoId ?? undefined,
            photos: photoFiles,
            plan: planFiles,
            cutlist: cutlistFiles,
            happened: text("happened"),
            cost: text("cost"),
            today: text("today"),
            month,
            deadline,
            dimensions: text("dimensions"),
            material: text("material"),
            country: text("country"),
          });
          if (!saved.ok) {
            setResult(saved);
            return;
          }
          router.push(`/admin/community/post/${saved.id}`);
        });
      }}
      className="flex flex-col gap-7"
    >
      <fieldset>
        <legend className="mb-2 text-[15px] font-bold">Type</legend>
        <div className="grid gap-0 sm:grid-cols-2">
          {TYPES.map((option) => (
            <label
              key={option.value}
              className={`-mb-0.5 -mr-0.5 flex min-h-[64px] cursor-pointer flex-col justify-center border-2 border-ink px-4 py-2 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${type === option.value ? "bg-ink text-white" : "bg-white text-ink"}`}
            >
              <input
                type="radio"
                className="sr-only"
                checked={type === option.value}
                onChange={() => setType(option.value)}
              />
              <span className="text-[13px] font-bold uppercase tracking-[0.06em]">{option.label}</span>
              <span className="text-[13px] opacity-80">{option.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <Segments legend="Room" value={room} options={ROOMS} onChange={setRoom} />

      {type !== "what_went_wrong" && type !== "price_this_job" && (
        <VideoUpload purpose="post" title={title} onChange={setVideoId} onBusy={setVideoBusy} />
      )}

      <label className={LABEL}>
        Title
        <input
          required
          minLength={3}
          maxLength={160}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={`${INPUT} font-normal`}
        />
      </label>
      <label className={LABEL}>
        {type === "from_the_job" ? "A few sentences (Slovak)" : "Text (Slovak)"}
        <textarea name="body" rows={5} maxLength={12000} className={`${AREA} font-normal`} />
        <span className="text-[13px] font-normal text-ink-muted">
          Write in Slovak. Members read it in their own language.
        </span>
      </label>

      {type === "what_went_wrong" && (
        <>
          <label className={LABEL}>
            What happened
            <textarea name="happened" required rows={4} className={`${AREA} font-normal`} />
          </label>
          <label className={LABEL}>
            What it cost (time, money)
            <textarea name="cost" required rows={2} className={`${AREA} font-normal`} />
          </label>
          <label className={LABEL}>
            What I do differently today
            <textarea name="today" required rows={4} className={`${AREA} font-normal`} />
          </label>
        </>
      )}

      {type === "build_of_the_month" && (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className={LABEL}>
              Month
              <input
                type="month"
                required
                value={month}
                onChange={(event) => {
                  setMonth(event.target.value);
                  setDeadline(endOfMonth(event.target.value));
                }}
                className={`${INPUT} font-normal`}
              />
            </label>
            <label className={LABEL}>
              Deadline
              <input
                type="date"
                required
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
                className={`${INPUT} font-normal`}
              />
            </label>
          </div>
          <FilePicker uploads={plan} allowPdf label="PDF plan (one file)" />
          <FilePicker uploads={cutlist} allowPdf label="Cut list PDF (one file)" />
        </>
      )}

      {type === "price_this_job" && (
        <>
          <label className={LABEL}>
            Dimensions
            <input name="dimensions" required maxLength={500} className={`${INPUT} font-normal`} />
          </label>
          <label className={LABEL}>
            Material
            <input name="material" required maxLength={500} className={`${INPUT} font-normal`} />
          </label>
          <label className={LABEL}>
            Country (two letters, e.g. SK)
            <input
              name="country"
              required
              maxLength={60}
              defaultValue="SK"
              className={`${INPUT} font-normal`}
            />
          </label>
        </>
      )}

      <FilePicker uploads={photos} allowPdf={false} label="Photos" />

      <Message result={result} />
      <button type="submit" disabled={pending || videoBusy} className="btn btn-yellow h-[60px] w-full text-[17px]">
        {pending ? "Publishing…" : "Publish"}
      </button>
    </form>
  );
}

/** Tom's answer to a "Look at this" request: a short video or text. */
export function AnswerForm({
  postId,
  title,
  answer,
}: {
  postId: string;
  title: string;
  answer: string;
}) {
  const router = useRouter();
  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoBusy, setVideoBusy] = useState(false);
  const [result, setResult] = useState<AdminResult | null>(null);
  const [pending, startTransition] = useTransition();
  const files = useUploads(true);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const body = String(new FormData(event.currentTarget).get("body") ?? "");
        setResult(null);
        startTransition(async () => {
          const uploaded = await files.upload();
          if (!uploaded) return;
          const saved = await answerLookAtThis({
            postId,
            body,
            videoId: videoId ?? undefined,
            files: uploaded,
          });
          setResult(saved);
          if (saved.ok) {
            files.clear();
            router.refresh();
          }
        });
      }}
      className="flex flex-col gap-5"
    >
      <VideoUpload purpose="answer" title={`Answer: ${title}`} onChange={setVideoId} onBusy={setVideoBusy} />
      <label className={LABEL}>
        Answer (Slovak)
        <textarea
          name="body"
          rows={6}
          maxLength={12000}
          defaultValue={answer}
          className={`${AREA} font-normal`}
        />
      </label>
      <FilePicker uploads={files} allowPdf label="Photos or PDF with the answer" />
      <Message result={result} />
      <button type="submit" disabled={pending || videoBusy} className="btn btn-yellow h-[56px] w-full sm:w-auto sm:self-start">
        {pending ? "Saving…" : answer ? "Save answer" : "Send answer"}
      </button>
      {!answer && (
        <p className="text-[13px] text-ink-muted">
          The member gets one e-mail that the answer is there.
        </p>
      )}
    </form>
  );
}

/** Price this job: the three numbers and the short story behind them. */
export function RevealForm({
  postId,
  title,
  reveal,
}: {
  postId: string;
  title: string;
  reveal?: { cost_eur: number; asked_eur: number; left_eur: number; text: string };
}) {
  const router = useRouter();
  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoBusy, setVideoBusy] = useState(false);
  const [result, setResult] = useState<AdminResult | null>(null);
  const [pending, startTransition] = useTransition();
  const photos = useUploads(false);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setResult(null);
        startTransition(async () => {
          const uploaded = await photos.upload();
          if (!uploaded) return;
          const saved = await revealPrice({
            postId,
            cost: String(data.get("cost") ?? ""),
            asked: String(data.get("asked") ?? ""),
            left: String(data.get("left") ?? ""),
            text: String(data.get("text") ?? ""),
            videoId: videoId ?? undefined,
            photos: uploaded,
          });
          setResult(saved);
          if (saved.ok) {
            photos.clear();
            router.refresh();
          }
        });
      }}
      className="flex flex-col gap-5"
    >
      <div className="grid gap-5 sm:grid-cols-3">
        {(
          [
            ["cost", "What it cost me (€)", reveal?.cost_eur],
            ["asked", "What I asked (€)", reveal?.asked_eur],
            ["left", "What was left (€)", reveal?.left_eur],
          ] as const
        ).map(([name, label, value]) => (
          <label key={name} className={LABEL}>
            {label}
            <input
              name={name}
              required
              inputMode="decimal"
              defaultValue={value ?? ""}
              className={`${INPUT} font-normal`}
            />
          </label>
        ))}
      </div>
      <VideoUpload purpose="reveal" title={`Reveal: ${title}`} onChange={setVideoId} onBusy={setVideoBusy} />
      <label className={LABEL}>
        Why (Slovak)
        <textarea
          name="text"
          rows={5}
          maxLength={12000}
          defaultValue={reveal?.text ?? ""}
          className={`${AREA} font-normal`}
        />
      </label>
      <FilePicker uploads={photos} allowPdf={false} label="Photos with the reveal" />
      <Message result={result} />
      <button type="submit" disabled={pending || videoBusy} className="btn btn-yellow h-[56px] w-full sm:w-auto sm:self-start">
        {pending ? "Saving…" : reveal ? "Save reveal" : "Reveal the price"}
      </button>
      {!reveal && (
        <p className="text-[13px] text-ink-muted">
          After the reveal nobody can guess any more, and everyone sees the numbers.
        </p>
      )}
    </form>
  );
}

/** Fix the text of an own post, move the deadline, add files or a video. */
export function EditPostForm({
  post,
}: {
  post: {
    id: string;
    type: PostType;
    title: string;
    body: string;
    room: "home" | "shop" | "both";
    deadline?: string;
  };
}) {
  const router = useRouter();
  const [room, setRoom] = useState(post.room);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoBusy, setVideoBusy] = useState(false);
  const [result, setResult] = useState<AdminResult | null>(null);
  const [pending, startTransition] = useTransition();
  const photos = useUploads(false);
  const plan = useUploads(true, { pdfOnly: true, max: 1 });
  const cutlist = useUploads(true, { pdfOnly: true, max: 1 });
  const botm = post.type === "build_of_the_month";

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setResult(null);
        startTransition(async () => {
          const [photoFiles, planFiles, cutlistFiles] = [
            await photos.upload(),
            botm ? await plan.upload() : [],
            botm ? await cutlist.upload() : [],
          ];
          if (!photoFiles || !planFiles || !cutlistFiles) return;
          const saved = await updateAdminPost({
            id: post.id,
            title: String(data.get("title") ?? ""),
            body: String(data.get("body") ?? ""),
            room,
            deadline: String(data.get("deadline") ?? "") || undefined,
            videoId: videoId ?? undefined,
            photos: photoFiles,
            plan: planFiles,
            cutlist: cutlistFiles,
          });
          setResult(saved);
          if (saved.ok) {
            photos.clear();
            plan.clear();
            cutlist.clear();
            router.refresh();
          }
        });
      }}
      className="flex flex-col gap-5"
    >
      <label className={LABEL}>
        Title
        <input name="title" required maxLength={160} defaultValue={post.title} className={`${INPUT} font-normal`} />
      </label>
      <label className={LABEL}>
        Text (Slovak)
        <textarea name="body" rows={6} maxLength={12000} defaultValue={post.body} className={`${AREA} font-normal`} />
      </label>
      <Segments legend="Room" value={room} options={ROOMS} onChange={setRoom} />
      {botm && (
        <>
          <label className={LABEL}>
            Deadline
            <input type="date" name="deadline" defaultValue={post.deadline ?? ""} className={`${INPUT} font-normal`} />
          </label>
          <FilePicker uploads={plan} allowPdf label="Replace the PDF plan" />
          <FilePicker uploads={cutlist} allowPdf label="Replace the cut list PDF" />
        </>
      )}
      <VideoUpload purpose="post" title={post.title} onChange={setVideoId} onBusy={setVideoBusy} />
      <FilePicker uploads={photos} allowPdf={false} label="Add photos" />
      <Message result={result} />
      <button type="submit" disabled={pending || videoBusy} className="btn btn-primary h-[52px] w-full sm:w-auto sm:self-start">
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

type ButtonAction =
  | { kind: "public"; id: string; value: boolean }
  | { kind: "hide"; target: "post" | "comment" | "build"; id: string; value: boolean }
  | { kind: "delete"; target: "post" | "comment" | "build"; id: string }
  | { kind: "resolve"; id: string }
  | { kind: "block"; id: string; value: boolean }
  | { kind: "captions"; id: string }
  | { kind: "video"; id: string }
  | { kind: "codeActive"; id: string; value: boolean }
  | { kind: "codeDelete"; id: string };

async function run(action: ButtonAction): Promise<AdminResult> {
  switch (action.kind) {
    case "public":
      return setShowPublic(action.id, action.value);
    case "hide":
      return setHidden(action.target, action.id, action.value);
    case "delete": {
      const result =
        action.target === "post"
          ? await deleteMyPost(action.id)
          : action.target === "comment"
            ? await deleteMyComment(action.id)
            : await deleteMyBuild(action.id);
      return result.ok ? { ok: true } : { ok: false, error: "Deleting failed." };
    }
    case "resolve":
      return resolveReport(action.id);
    case "block":
      return setBlocked(action.id, action.value);
    case "captions":
      return retryVideoCaptions(action.id);
    case "video":
      return refreshVideo(action.id);
    case "codeActive":
      return setPartnerCodeActive(action.id, action.value);
    case "codeDelete":
      return deletePartnerCode(action.id);
  }
}

/** One admin button. `confirm` asks once more (second tap) before it runs. */
export function AdminButton({
  action,
  label,
  confirm,
  strong = false,
  after,
}: {
  action: ButtonAction;
  label: string;
  confirm?: string;
  strong?: boolean;
  /** Where to go afterwards (after deleting a post). */
  after?: string;
}) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const go = () =>
    startTransition(async () => {
      const result = await run(action);
      setAsking(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      if (after) router.push(after);
      else router.refresh();
    });

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {asking ? (
        <>
          <span className="text-[14px] font-bold">{confirm}</span>
          <button type="button" disabled={pending} onClick={go} className="btn btn-primary">
            Yes
          </button>
          <button
            type="button"
            onClick={() => setAsking(false)}
            className="min-h-11 cursor-pointer px-2 text-[14px] font-bold underline underline-offset-4"
          >
            No
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => (confirm ? setAsking(true) : go())}
          className={strong ? "btn btn-primary" : "btn btn-secondary"}
        >
          {pending ? "…" : label}
        </button>
      )}
      {error && (
        <span role="alert" className="text-[14px] font-bold">
          {error}
        </span>
      )}
    </span>
  );
}

export function LimitForm({ value }: { value: number }) {
  const router = useRouter();
  const [result, setResult] = useState<AdminResult | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const limit = Number(new FormData(event.currentTarget).get("limit"));
        startTransition(async () => {
          setResult(await setLookAtThisLimit(limit));
          router.refresh();
        });
      }}
      className="flex flex-wrap items-end gap-3"
    >
      <label className={LABEL}>
        “Look at this” requests per member and calendar month
        <input
          name="limit"
          type="number"
          min={0}
          max={31}
          required
          defaultValue={value}
          className={`${INPUT} max-w-[140px] font-normal`}
        />
      </label>
      <button type="submit" disabled={pending} className="btn btn-secondary h-[52px]">
        Save
      </button>
      <Message result={result} />
    </form>
  );
}

export function PartnerCodeForm() {
  const router = useRouter();
  const [result, setResult] = useState<AdminResult | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const text = (name: string) => String(data.get(name) ?? "");
        startTransition(async () => {
          const saved = await addPartnerCode({
            partner: text("partner"),
            description: text("description"),
            code: text("code"),
            url: text("url"),
          });
          setResult(saved);
          if (saved.ok) {
            form.reset();
            router.refresh();
          }
        });
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      <label className={LABEL}>
        Partner
        <input name="partner" required maxLength={80} className={`${INPUT} font-normal`} />
      </label>
      <label className={LABEL}>
        Code
        <input name="code" required maxLength={60} className={`${INPUT} font-normal`} />
      </label>
      <label className={`${LABEL} sm:col-span-2`}>
        What the member gets (English, shown as written)
        <input name="description" maxLength={300} className={`${INPUT} font-normal`} />
      </label>
      <label className={`${LABEL} sm:col-span-2`}>
        Link (https://…)
        <input name="url" type="url" maxLength={300} className={`${INPUT} font-normal`} />
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={pending} className="btn btn-secondary h-[52px]">
          Add code
        </button>
        <Message result={result} />
      </div>
    </form>
  );
}
