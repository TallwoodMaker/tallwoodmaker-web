import { after } from "next/server";
import {
  advanceVideo,
  bunnyLibraryId,
  verifyBunnyWebhook,
} from "@/lib/community/video";

/** Translating captions into seven languages takes a while (seconds). */
export const maxDuration = 300;

/**
 * Bunny Stream calls this when a video changes state (set the URL in the
 * library's API settings: https://tallwoodmaker.com/api/community/video-webhook).
 * The call is checked against the library's read-only key, answered at
 * once, and the work (marking the video ready, asking for the transcript,
 * translating the captions) runs after the answer.
 *
 * Bunny's Status: 3 finished, 4 playable, 5 failed, 9 captions generated,
 * 11 caption generation failed. The daily cron does the same for anything
 * a missed call left behind.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyBunnyWebhook(raw, request.headers)) {
    return new Response("Unauthorized", { status: 401 });
  }
  let event: { VideoLibraryId?: number | string; VideoGuid?: string; Status?: number };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const videoId = event.VideoGuid;
  if (
    !videoId ||
    !/^[0-9a-f-]{36}$/i.test(videoId) ||
    String(event.VideoLibraryId) !== bunnyLibraryId()
  ) {
    return new Response("Ignored", { status: 200 });
  }
  if ([3, 4, 5, 9, 11].includes(Number(event.Status))) {
    after(() =>
      advanceVideo(videoId, { captionsFailed: Number(event.Status) === 11 }).catch((error) =>
        console.error(`Video webhook work failed for ${videoId}:`, error)
      )
    );
  }
  return new Response("OK", { status: 200 });
}
