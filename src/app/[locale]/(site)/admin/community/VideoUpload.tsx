"use client";

import { useEffect, useRef, useState } from "react";
import * as tus from "tus-js-client";
import {
  finishVideoUpload,
  resumeVideoUpload,
  startVideoUpload,
} from "@/lib/community/adminActions";

type Props = {
  purpose: "post" | "answer" | "reveal";
  /** Used as the video's name in Bunny. */
  title: string;
  onChange: (videoId: string | null) => void;
  /** True while a video is on its way: the form should not be sent yet. */
  onBusy?: (busy: boolean) => void;
};

const KEY = "twm-community-video:";
const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(0)} MB`;

/**
 * Video from the phone, sent straight to Bunny Stream in pieces (TUS).
 * It shows progress, keeps trying when the signal drops, and continues
 * where it stopped when the same file is picked again after the page was
 * closed (the unfinished upload is remembered on this phone).
 */
export default function VideoUpload({ purpose, title, onChange, onBusy }: Props) {
  const upload = useRef<tus.Upload | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<"idle" | "starting" | "uploading" | "stalled" | "done" | "error">("idle");
  const [progress, setProgress] = useState({ sent: 0, total: 0 });
  const [message, setMessage] = useState<string | null>(null);

  const busy = state === "starting" || state === "uploading" || state === "stalled";
  useEffect(() => {
    onBusy?.(busy);
  }, [busy, onBusy]);

  /**
   * Carry on now. The library may already have a retry of its own waiting:
   * stop that first, or two uploads would run on the same file.
   */
  async function carryOn() {
    const task = upload.current;
    if (!task) return;
    setState("uploading");
    setMessage(null);
    await task.abort().catch(() => undefined);
    if (upload.current === task) task.start();
  }

  // Signal back: carry on by itself.
  useEffect(() => {
    const online = () => {
      if (state === "stalled") void carryOn();
    };
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, [state]);

  async function begin(picked: File) {
    setFile(picked);
    setMessage(null);
    setState("starting");
    setProgress({ sent: 0, total: picked.size });
    // Name and size only: an iPhone gives the same video a new date each
    // time it is picked from Photos.
    const fingerprint = `${KEY}${picked.name}-${picked.size}`;

    // An unfinished upload of this very file? Then continue it.
    let creds = null;
    let resumed = false;
    try {
      const known = localStorage.getItem(fingerprint);
      if (known) {
        const again = await resumeVideoUpload(known);
        if (again.ok) {
          creds = again.upload;
          resumed = true;
        } else {
          localStorage.removeItem(fingerprint);
        }
      }
    } catch {
      // No storage: start fresh.
    }
    if (!creds) {
      const started = await startVideoUpload({
        title: title || picked.name,
        purpose,
      });
      if (!started.ok) {
        setState("error");
        setMessage(started.error);
        return;
      }
      creds = started.upload;
      try {
        localStorage.setItem(fingerprint, creds.videoId);
      } catch {
        // Fine: only the continue-after-closing part is lost.
      }
    }
    const videoId = creds.videoId;

    const task = new tus.Upload(picked, {
      endpoint: creds.endpoint,
      // Short waits first, then up to a minute, for about ten minutes.
      retryDelays: [0, 2000, 5000, 10000, 20000, 30000, 60000, 60000, 60000, 60000, 60000, 60000, 60000, 60000],
      chunkSize: 8 * 1024 * 1024,
      fingerprint: async () => fingerprint,
      removeFingerprintOnSuccess: true,
      headers: {
        AuthorizationSignature: creds.signature,
        AuthorizationExpire: String(creds.expirationTime),
        VideoId: videoId,
        LibraryId: creds.libraryId,
      },
      metadata: { filetype: picked.type || "video/mp4", title: title || picked.name },
      onProgress: (sent, total) => {
        setState("uploading");
        setProgress({ sent, total });
      },
      onShouldRetry: (error) => {
        // A refused request (expired or wrong signature) won't get better
        // by waiting; a dropped connection or a busy server will.
        const status = (error as tus.DetailedError).originalResponse?.getStatus() ?? 0;
        if (status >= 400 && status < 500 && status !== 409 && status !== 423) {
          return false;
        }
        setState("stalled");
        return true;
      },
      onError: () => {
        setState("stalled");
        setMessage("The upload stopped. It continues when the signal is back, or tap Continue.");
      },
      onSuccess: async () => {
        try {
          localStorage.removeItem(fingerprint);
        } catch {
          // ignore
        }
        // Only a hint for the server; the video is uploaded either way.
        await finishVideoUpload(videoId).catch(() => undefined);
        setState("done");
        setMessage(null);
        onChange(videoId);
      },
    });
    upload.current = task;
    if (resumed) {
      const previous = await task.findPreviousUploads();
      const newest = [...previous].sort(
        (a, b) => new Date(b.creationTime).getTime() - new Date(a.creationTime).getTime()
      )[0];
      if (newest) task.resumeFromPreviousUpload(newest);
    }
    setState("uploading");
    task.start();
  }

  function reset() {
    upload.current?.abort().catch(() => undefined);
    upload.current = null;
    setFile(null);
    setState("idle");
    setMessage(null);
    onChange(null);
  }

  const percent = progress.total ? Math.floor((progress.sent / progress.total) * 100) : 0;

  return (
    <div className="flex flex-col gap-3">
      <span className="text-[15px] font-bold">Video</span>
      {state === "idle" || state === "error" ? (
        <label className="btn btn-secondary h-[56px] w-full cursor-pointer sm:w-auto sm:self-start">
          Choose video
          <input
            type="file"
            accept="video/*"
            className="sr-only"
            onChange={(event) => {
              const picked = event.target.files?.[0];
              event.target.value = "";
              if (picked) void begin(picked);
            }}
          />
        </label>
      ) : (
        <div className="flex flex-col gap-2 border-2 border-ink p-4">
          <p className="break-words text-[15px] font-bold">{file?.name}</p>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={state === "done" ? 100 : percent}
            aria-label="Video upload"
            className="h-4 w-full border-2 border-ink bg-white"
          >
            <div
              className={`h-full ${state === "done" ? "bg-ink" : "bg-brand"}`}
              style={{ width: `${state === "done" ? 100 : percent}%` }}
            />
          </div>
          <p role="status" className="text-[14px] font-bold">
            {state === "done"
              ? "Uploaded. You can publish."
              : state === "starting"
                ? "Starting…"
                : `${percent}% · ${mb(progress.sent)} of ${mb(progress.total)}${state === "stalled" ? " · waiting for signal" : ""}`}
          </p>
          <div className="flex flex-wrap gap-3">
            {state === "stalled" && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void carryOn()}
              >
                Continue
              </button>
            )}
            <button
              type="button"
              onClick={reset}
              className="min-h-11 cursor-pointer px-1 text-[14px] font-bold underline underline-offset-4"
            >
              {state === "done" ? "Remove video" : "Cancel upload"}
            </button>
          </div>
        </div>
      )}
      {message && (
        <p role="alert" className="text-[14px] font-bold">
          {message}
        </p>
      )}
      <p className="text-[13px] leading-[1.45] text-ink-muted">
        Straight from the phone, up to about 10 minutes. Keep this page open while it uploads; if
        it closes, pick the same file again and it carries on.
      </p>
    </div>
  );
}
