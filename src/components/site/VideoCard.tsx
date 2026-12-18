import type { LongFormVideo } from "@/config/videos";

/** A YouTube video: thumbnail with its length, title and series. */
export default function VideoCard({ video }: { video: LongFormVideo }) {
  return (
    <a
      href={`https://www.youtube.com/watch?v=${video.id}`}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col text-ink hover:text-ink"
    >
      <span className="relative block aspect-video overflow-hidden bg-sand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
        />
        <span className="absolute bottom-0 right-0 bg-ink px-2 py-1 label-mono text-white">
          {video.duration}
        </span>
      </span>
      <span className="mt-4 label-mono text-ink-muted">{video.tag}</span>
      <span className="mt-1.5 text-[17px] font-bold leading-[1.3] underline-offset-4 group-hover:underline">
        {video.title}
      </span>
    </a>
  );
}
