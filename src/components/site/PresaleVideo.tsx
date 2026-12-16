"use client";

import { useState } from "react";

/**
 * The pre-sale video on /ai. Nothing is requested from YouTube until the
 * visitor presses play: before that it is a plain dark box with a play
 * button (no thumbnail from YouTube either). After the click the player
 * loads from youtube-nocookie.com, YouTube's privacy-enhanced mode.
 */
export default function PresaleVideo({
  youtubeId,
  title,
  playLabel,
  note,
}: {
  youtubeId: string;
  /** Accessible name of the player. */
  title: string;
  playLabel: string;
  /** Says under the box that the video comes from YouTube. */
  note: string;
}) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative aspect-video w-full overflow-hidden rounded-[14px] bg-ink">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1&rel=0`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 h-full w-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-4 text-cream"
          >
            <span className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-brand text-ink transition-transform group-hover:scale-105">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="ml-1 h-8 w-8 fill-current"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            <span className="text-[16px] font-semibold">{playLabel}</span>
          </button>
        )}
      </div>
      <p className="text-[13px] leading-[1.5] text-ink-muted">{note}</p>
    </div>
  );
}
