import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { LOCALES } from "@/i18n/routing";
import { SITE_URL } from "@/i18n/metadata";
import { translateTexts } from "./translate";
import { sendOwnerNotice } from "./email";
import type { Video } from "./types";

/**
 * Tom's videos (zadanie-5, part 3) live in Bunny Stream.
 *
 *   upload    browser -> Bunny directly, resumable (TUS), signed here
 *   playback  Bunny's player in an iframe, with a signed link that only
 *             the members' pages hand out (embed view token authentication)
 *   captions  Bunny transcribes the Slovak speech; this file translates the
 *             captions into the site's languages and uploads them as WebVTT
 *
 * Needs (see the end of the task report):
 *   BUNNY_STREAM_LIBRARY_ID, BUNNY_STREAM_API_KEY, BUNNY_STREAM_TOKEN_KEY,
 *   BUNNY_STREAM_CDN_HOSTNAME, BUNNY_STREAM_READ_ONLY_KEY (webhook check)
 */

const API = process.env.BUNNY_STREAM_API_BASE ?? "https://video.bunnycdn.com";
export const TUS_ENDPOINT =
  process.env.BUNNY_STREAM_TUS_ENDPOINT ?? "https://video.bunnycdn.com/tusupload";
const PLAYER =
  process.env.BUNNY_STREAM_PLAYER_BASE ?? "https://player.mediadelivery.net";

/** Tom speaks Slovak in the videos. */
export const VIDEO_SOURCE_LANG = "sk";

const LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  de: "Deutsch",
  es: "Español",
  pt: "Português",
  fr: "Français",
  pl: "Polski",
  cs: "Čeština",
  sk: "Slovenčina",
};

function config() {
  const libraryId = process.env.BUNNY_STREAM_LIBRARY_ID;
  const apiKey = process.env.BUNNY_STREAM_API_KEY;
  if (!libraryId || !apiKey) return null;
  return {
    libraryId,
    apiKey,
    tokenKey: process.env.BUNNY_STREAM_TOKEN_KEY ?? null,
    cdnHost: process.env.BUNNY_STREAM_CDN_HOSTNAME ?? null,
    readOnlyKey: process.env.BUNNY_STREAM_READ_ONLY_KEY ?? null,
  };
}

export function videoConfigured(): boolean {
  return config() !== null;
}

async function api<T>(
  path: string,
  init: { method?: string; body?: unknown } = {}
): Promise<T> {
  const cfg = config();
  if (!cfg) throw new Error("Bunny Stream is not configured");
  const response = await fetch(`${API}/library/${cfg.libraryId}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Accept: "application/json",
      AccessKey: cfg.apiKey,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(
      `Bunny ${init.method ?? "GET"} ${path}: ${response.status} ${(await response.text()).slice(0, 300)}`
    );
  }
  return (await response.json()) as T;
}

export type UploadCredentials = {
  videoId: string;
  libraryId: string;
  expirationTime: number;
  signature: string;
  endpoint: string;
};

function sign(videoId: string): UploadCredentials {
  const cfg = config()!;
  // A day is plenty for a phone upload that keeps dropping out.
  const expirationTime = Math.floor(Date.now() / 1000) + 24 * 60 * 60;
  const signature = createHash("sha256")
    .update(`${cfg.libraryId}${cfg.apiKey}${expirationTime}${videoId}`)
    .digest("hex");
  return {
    videoId,
    libraryId: cfg.libraryId,
    expirationTime,
    signature,
    endpoint: TUS_ENDPOINT,
  };
}

/** Creates the video in Bunny and our row for it; returns upload access. */
export async function createVideoUpload(args: {
  title: string;
  userId: string;
  purpose: Video["purpose"];
  postId?: string;
}): Promise<UploadCredentials> {
  const video = await api<{ guid: string }>("/videos", {
    method: "POST",
    body: { title: args.title.slice(0, 120) || "Community video" },
  });
  const { error } = await createAdminClient().from("community_videos").insert({
    id: video.guid,
    post_id: args.postId ?? null,
    purpose: args.purpose,
    status: "uploading",
    created_by: args.userId,
  });
  if (error) throw error;
  return sign(video.guid);
}

/** New signature for an upload that is resumed later. */
export function resignVideoUpload(videoId: string): UploadCredentials {
  return sign(videoId);
}

/**
 * Signed player link for a member, valid for six hours, with the captions
 * of their language switched on when that language is available.
 */
export function videoEmbedUrl(video: Video, locale: string): string | null {
  const cfg = config();
  // Never an unsigned link: without the token key there is no player.
  if (!cfg?.tokenKey) return null;
  const params = new URLSearchParams();
  const expires = Math.floor(Date.now() / 1000) + 6 * 60 * 60;
  params.set(
    "token",
    createHash("sha256")
      .update(`${cfg.tokenKey}${video.id}${expires}`)
      .digest("hex")
  );
  params.set("expires", String(expires));
  params.set("autoplay", "false");
  params.set("preload", "false");
  params.set("rememberPosition", "true");
  if (video.captions_langs.includes(locale)) params.set("captions", locale);
  if ((LOCALES as readonly string[]).includes(locale)) params.set("lang", locale);
  return `${PLAYER}/embed/${cfg.libraryId}/${video.id}?${params}`;
}

type BunnyVideo = {
  guid: string;
  status: number;
  length: number;
  encodeProgress: number;
  availableResolutions?: string | null;
  captions: { srclang: string | null; label: string | null }[] | null;
};

export async function deleteVideo(videoId: string): Promise<void> {
  try {
    await api(`/videos/${videoId}`, { method: "DELETE" });
  } catch (error) {
    console.error(`Deleting video ${videoId} failed:`, error);
  }
}

// --- WebVTT ----------------------------------------------------------------

export type Cue = { start: string; end: string; text: string };

const TIMING = /^((?:\d{2,}:)?\d{2}:\d{2}[.,]\d{3})\s+-->\s+((?:\d{2,}:)?\d{2}:\d{2}[.,]\d{3})/;

/** Reads the cues of a WebVTT (or SRT) file; anything else is skipped. */
export function parseVtt(source: string): Cue[] {
  const cues: Cue[] = [];
  for (const block of source.replace(/\r/g, "").split(/\n{2,}/)) {
    const lines = block.split("\n").filter((line) => line.trim() !== "");
    const at = lines.findIndex((line) => TIMING.test(line));
    if (at === -1) continue;
    const [, start, end] = lines[at].match(TIMING)!;
    const text = lines
      .slice(at + 1)
      .join("\n")
      .replace(/<[^>]+>/g, "")
      .trim();
    if (!text) continue;
    cues.push({
      start: start.replace(",", "."),
      end: end.replace(",", "."),
      text,
    });
  }
  return cues;
}

export function buildVtt(cues: Cue[]): string {
  return (
    "WEBVTT\n\n" +
    cues
      .map((cue, index) => `${index + 1}\n${cue.start} --> ${cue.end}\n${cue.text}`)
      .join("\n\n") +
    "\n"
  );
}

/** The spoken text as paragraphs, for showing under the video. */
export function cuesToTranscript(cues: Cue[]): string {
  const paragraphs: string[] = [];
  let current = "";
  for (const cue of cues) {
    current += (current ? " " : "") + cue.text.replace(/\n/g, " ");
    if (/[.!?…]$/.test(cue.text.trim()) && current.length > 320) {
      paragraphs.push(current);
      current = "";
    }
  }
  if (current) paragraphs.push(current);
  return paragraphs.join("\n\n");
}

// --- Captions pipeline -----------------------------------------------------

async function setVideo(id: string, fields: Record<string, unknown>) {
  const { error } = await createAdminClient()
    .from("community_videos")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) console.error(`Updating video ${id} failed:`, error);
}

/** Asks Bunny to transcribe the Slovak speech (one language is billed). */
async function requestTranscription(videoId: string): Promise<void> {
  await api(`/videos/${videoId}/transcribe`, {
    method: "POST",
    body: {
      sourceLanguage: VIDEO_SOURCE_LANG,
      targetLanguages: [VIDEO_SOURCE_LANG],
    },
  });
}

async function fetchSourceCaptions(
  videoId: string,
  info: BunnyVideo
): Promise<Cue[] | null> {
  const cfg = config();
  if (!cfg?.cdnHost) throw new Error("BUNNY_STREAM_CDN_HOSTNAME is not set");
  // Bunny names its own captions "sk" or "sk-auto".
  const track = (info.captions ?? []).find((caption) =>
    (caption.srclang ?? "").toLowerCase().startsWith(VIDEO_SOURCE_LANG)
  );
  if (!track?.srclang) return null;
  const base = /^https?:\/\//.test(cfg.cdnHost)
    ? cfg.cdnHost
    : `https://${cfg.cdnHost}`;
  const response = await fetch(
    `${base}/${videoId}/captions/${track.srclang}.vtt`,
    // The library only serves its files to the site and the player.
    { headers: { Referer: `${SITE_URL}/` }, cache: "no-store" }
  );
  if (!response.ok) {
    throw new Error(`Captions file: ${response.status}`);
  }
  return parseVtt(await response.text());
}

async function uploadCaptions(videoId: string, lang: string, cues: Cue[]) {
  await api(`/videos/${videoId}/captions/${lang}`, {
    method: "POST",
    body: {
      srclang: lang,
      label: LANGUAGE_LABELS[lang] ?? lang,
      captionsFile: Buffer.from(buildVtt(cues), "utf8").toString("base64"),
    },
  });
}

async function captionsFailed(videoId: string, reason: string) {
  await setVideo(videoId, { captions_status: "failed", captions_error: reason });
  const { data } = await createAdminClient()
    .from("community_videos")
    .select("post_id")
    .eq("id", videoId)
    .maybeSingle<{ post_id: string | null }>();
  await sendOwnerNotice({
    subject: "Titulky k videu sa nepodarilo vytvoriť",
    paragraphs: [
      "Video je zverejnené, ale bez titulkov a bez preloženého textu pod ním.",
      `Dôvod: ${reason}`,
      "V admine komunity pri príspevku je tlačidlo „Skúsiť titulky znova“.",
    ],
    button: data?.post_id
      ? {
          label: "Otvoriť príspevok v admine",
          url: `${SITE_URL}/admin/community/post/${data.post_id}`,
        }
      : undefined,
    tag: "community-captions-failed",
    // One notice per video and day (a retry the next day may fail differently).
    idempotencyKey: `community-captions-failed-${videoId}-${new Date().toISOString().slice(0, 10)}`,
  });
}

/**
 * Moves one video a step forward. Called by Bunny's webhook, by the daily
 * cron for anything the webhook missed, and by "try again" in the admin.
 *
 *   uploading/processing -> ready            once Bunny has encoded it
 *   ready + no captions  -> pending          transcription requested
 *   pending              -> ready | failed   captions translated and stored
 *
 * A video is published as soon as it is ready; captions come later and a
 * failure never hides the video.
 */
export async function advanceVideo(
  videoId: string,
  hint?: { captionsFailed?: boolean }
): Promise<void> {
  if (!config()) return;
  const admin = createAdminClient();
  const { data: row } = await admin
    .from("community_videos")
    .select("*")
    .eq("id", videoId)
    .maybeSingle<Video>();
  if (!row) return;

  let info: BunnyVideo;
  try {
    info = await api<BunnyVideo>(`/videos/${videoId}`);
  } catch (error) {
    console.error(`Reading video ${videoId} failed:`, error);
    return;
  }

  // Get Video status (not the webhook's numbering): 0 created, 1 uploaded,
  // 2 processing, 3 transcoding, 4 finished, 5 error, 6 upload failed,
  // 7 and 8 are steps of just-in-time encoding.
  if (info.status === 5 || info.status === 6) {
    await setVideo(videoId, { status: "failed" });
    return;
  }
  const finished = info.status === 4;
  // Playable before the encode is finished once a first resolution exists.
  const playable =
    finished || (info.status === 3 && !!info.availableResolutions);
  if (!playable) {
    if (row.status === "uploading" && info.status >= 1) {
      await setVideo(videoId, { status: "processing" });
    }
    return;
  }
  if (row.status !== "ready") {
    await setVideo(videoId, { status: "ready", duration: info.length || null });
  }

  if (hint?.captionsFailed && row.captions_status !== "ready") {
    await captionsFailed(videoId, "Bunny nevedelo prepísať reč vo videu.");
    return;
  }
  if (row.captions_status === "ready" || row.captions_status === "failed") {
    return;
  }

  try {
    if (row.captions_status === "none") {
      // Transcription needs the finished encode.
      if (!finished) return;
      // Webhook, cron and "check now" can arrive together: only the call
      // that flips none -> pending asks (and pays) for the transcription.
      if (!(await claimCaptions(videoId, "none", "pending"))) return;
      try {
        await requestTranscription(videoId);
      } catch (error) {
        await setVideo(videoId, { captions_status: "none" });
        throw error;
      }
      return;
    }
    if (row.captions_status === "translating") {
      // A run that died half way (time limit): let the next call start over.
      const since = Date.now() - new Date(row.updated_at ?? 0).getTime();
      if (since > 20 * 60 * 1000) await claimCaptions(videoId, "translating", "pending");
      return;
    }
    if (row.captions_status !== "pending") return;

    // pending: are Bunny's captions there yet?
    const cues = await fetchSourceCaptions(videoId, info);
    if (!cues) return;
    if (!cues.length) {
      await captionsFailed(videoId, "Vo videu sa nenašla žiadna reč.");
      return;
    }
    // Same here: one call translates, the others leave.
    if (!(await claimCaptions(videoId, "pending", "translating"))) return;

    const done: string[] = [];
    await uploadCaptions(videoId, VIDEO_SOURCE_LANG, cues);
    done.push(VIDEO_SOURCE_LANG);

    const targets = LOCALES.filter((lang) => lang !== VIDEO_SOURCE_LANG);
    const texts = cues.map((cue) => cue.text);
    // One language after another: a 10-minute video is many requests and
    // a new API key has low rate limits. A language that fails is left out;
    // the others stay.
    for (const lang of targets) {
      try {
        const translated = await translateTexts(
          texts,
          lang,
          "These are consecutive subtitle lines of one video, spoken in Slovak by a carpenter on a job. Keep every line as one subtitle with the same id; do not merge or split lines."
        );
        // A language is only offered when every line came back.
        if (translated.some((item) => !item)) continue;
        await uploadCaptions(
          videoId,
          lang,
          cues.map((cue, index) => ({ ...cue, text: translated[index]!.text }))
        );
        done.push(lang);
      } catch (error) {
        console.error(`Captions ${lang} for video ${videoId} failed:`, error);
      }
    }

    await setVideo(videoId, {
      captions_status: "ready",
      captions_langs: done,
      transcript: cuesToTranscript(cues),
      transcript_lang: VIDEO_SOURCE_LANG,
      captions_error:
        done.length < LOCALES.length
          ? `Preklad titulkov chýba pre: ${LOCALES.filter((lang) => !done.includes(lang)).join(", ")}`
          : null,
    });
  } catch (error) {
    await captionsFailed(videoId, (error as Error).message.slice(0, 300));
  }
}

/** Moves captions_status from one value to the next; false when another call got there first. */
async function claimCaptions(
  videoId: string,
  from: Video["captions_status"],
  to: Video["captions_status"]
): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from("community_videos")
    .update({ captions_status: to, captions_error: null, updated_at: new Date().toISOString() })
    .eq("id", videoId)
    .eq("captions_status", from)
    .select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}

/** "Try again" in the admin: forgets a failure and starts over. */
export async function retryCaptions(videoId: string): Promise<void> {
  await setVideo(videoId, { captions_status: "none", captions_error: null });
  try {
    await api(`/videos/${videoId}/transcribe?force=true`, {
      method: "POST",
      body: {
        sourceLanguage: VIDEO_SOURCE_LANG,
        targetLanguages: [VIDEO_SOURCE_LANG],
      },
    });
    await setVideo(videoId, { captions_status: "pending" });
  } catch (error) {
    await captionsFailed(videoId, (error as Error).message.slice(0, 300));
  }
}

/**
 * Checks Bunny's webhook signature: HMAC-SHA256 of the raw body with the
 * library's read-only API key, hex, in X-BunnyStream-Signature.
 */
export function verifyBunnyWebhook(rawBody: string, headers: Headers): boolean {
  const key = config()?.readOnlyKey;
  if (!key) return false;
  if (
    headers.get("x-bunnystream-signature-version") !== "v1" ||
    headers.get("x-bunnystream-signature-algorithm") !== "hmac-sha256"
  ) {
    return false;
  }
  const given = headers.get("x-bunnystream-signature") ?? "";
  const expected = createHmac("sha256", key).update(rawBody).digest("hex");
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function bunnyLibraryId(): string | null {
  return config()?.libraryId ?? null;
}
