import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { createAdminClient } from "@/lib/supabase/admin";
import { COMMUNITY } from "@/config/community";
import type { Media } from "./types";

export const MEDIA_BUCKET = "community-media";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const PDF_TYPE = "application/pdf";

export type UploadRequest = { name: string; type: string; size: number };
export type UploadSlot = { path: string; token: string };

/**
 * Checks the files a member wants to send and hands back one signed
 * upload link per file. The browser then uploads straight to storage
 * (photos are up to 8 MB, more than a server action may carry), into
 * incoming/<user>/…; nothing there is shown to anyone until a post picks
 * it up (attachUploads).
 */
export async function createUploadSlots(
  userId: string,
  files: UploadRequest[],
  options: { allowPdf: boolean }
): Promise<UploadSlot[] | "invalid"> {
  if (!files.length || files.length > COMMUNITY.maxPhotos) return "invalid";
  for (const file of files) {
    const image = IMAGE_TYPES.has(file.type);
    const pdf = options.allowPdf && file.type === PDF_TYPE;
    if (!image && !pdf) return "invalid";
    const limit = image ? COMMUNITY.maxPhotoBytes : COMMUNITY.maxPdfBytes;
    if (!Number.isFinite(file.size) || file.size <= 0 || file.size > limit) {
      return "invalid";
    }
  }
  const storage = createAdminClient().storage.from(MEDIA_BUCKET);
  const slots: UploadSlot[] = [];
  for (const file of files) {
    const extension = file.type === PDF_TYPE ? "pdf" : file.type.split("/")[1];
    const path = `incoming/${userId}/${randomUUID()}.${extension}`;
    const { data, error } = await storage.createSignedUploadUrl(path);
    if (error || !data) throw error ?? new Error("No upload link");
    slots.push({ path, token: data.token });
  }
  return slots;
}

/**
 * Moves uploaded files from incoming/ to their post. Photos are turned the
 * right way up, made smaller (longest side 1800 px) and saved as JPEG
 * without location data; PDFs are kept as they are. Paths that don't
 * belong to this member are ignored.
 */
export async function attachUploads(args: {
  userId: string;
  postId: string;
  buildId?: string;
  paths: string[];
  role?: Media["role"];
  names?: (string | undefined)[];
  allowPdf: boolean;
}): Promise<number> {
  const admin = createAdminClient();
  const storage = admin.storage.from(MEDIA_BUCKET);
  const prefix = `incoming/${args.userId}/`;
  // Name and path stay together when a path is dropped.
  const entries = args.paths
    .map((path, index) => ({ path, name: args.names?.[index] }))
    .filter(({ path }) => path.startsWith(prefix) && !path.includes(".."))
    .slice(0, COMMUNITY.maxPhotos);
  const paths = entries.map((entry) => entry.path);
  let saved = 0;

  for (const [index, { path, name }] of entries.entries()) {
    try {
      const { data: blob, error } = await storage.download(path);
      if (error || !blob) throw error ?? new Error("Download failed");
      const input = Buffer.from(await blob.arrayBuffer());
      const isPdf = path.endsWith(".pdf");
      if (isPdf && !args.allowPdf) continue;

      let body: Buffer = input;
      let width: number | null = null;
      let height: number | null = null;
      let target = `posts/${args.postId}/${randomUUID()}`;
      if (isPdf) {
        if (input.subarray(0, 5).toString("latin1") !== "%PDF-") continue;
        target += ".pdf";
      } else {
        if (input.length > COMMUNITY.maxPhotoBytes) continue;
        const result = await sharp(input)
          .rotate()
          .resize({
            width: COMMUNITY.photoMaxSide,
            height: COMMUNITY.photoMaxSide,
            fit: "inside",
            withoutEnlargement: true,
          })
          .jpeg({ quality: 82, mozjpeg: true })
          .toBuffer({ resolveWithObject: true });
        body = result.data;
        width = result.info.width;
        height = result.info.height;
        target += ".jpg";
      }

      const { error: uploadError } = await storage.upload(target, body, {
        contentType: isPdf ? PDF_TYPE : "image/jpeg",
        upsert: false,
      });
      if (uploadError) throw uploadError;

      const { error: rowError } = await admin.from("community_media").insert({
        post_id: args.postId,
        build_id: args.buildId ?? null,
        owner_id: args.userId,
        kind: isPdf ? "pdf" : "image",
        role: args.role ?? "photo",
        path: target,
        name: name?.slice(0, 120) ?? null,
        width,
        height,
        bytes: body.length,
        sort: index,
      });
      if (rowError) {
        await storage.remove([target]);
        throw rowError;
      }
      saved += 1;
    } catch (error) {
      console.error(`Attaching upload ${path} failed:`, error);
    }
  }
  // The originals are no longer needed, whether they were used or not.
  if (paths.length) await storage.remove(paths);
  return saved;
}

/** Adds a one-hour signed link to every media row. */
export async function signMedia(media: Media[]): Promise<Media[]> {
  if (!media.length) return media;
  const { data, error } = await createAdminClient()
    .storage.from(MEDIA_BUCKET)
    .createSignedUrls(
      media.map((item) => item.path),
      60 * 60
    );
  if (error || !data) {
    console.error("Signing media links failed:", error);
    return media;
  }
  const byPath = new Map(data.map((item) => [item.path, item.signedUrl]));
  return media.map((item) => ({ ...item, url: byPath.get(item.path) ?? undefined }));
}

/** Deletes the stored files of media rows (the rows go with their post). */
export async function removeMediaFiles(paths: string[]): Promise<void> {
  if (!paths.length) return;
  const { error } = await createAdminClient()
    .storage.from(MEDIA_BUCKET)
    .remove(paths);
  if (error) console.error("Removing media files failed:", error);
}
