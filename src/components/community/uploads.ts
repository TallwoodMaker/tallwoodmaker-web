"use client";

import { useCallback, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { COMMUNITY } from "@/config/community";
import { requestUploads } from "@/lib/community/actions";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type UploadError = "tooMany" | "type" | "size" | "failed";

/**
 * Photos (and, where allowed, PDFs) picked for a post: checks them, and on
 * `upload()` sends them straight to storage with the signed links the
 * server hands out. Returns the stored paths for the action that saves
 * the post.
 */
export function useUploads(
  allowPdf: boolean,
  options: { pdfOnly?: boolean; max?: number } = {}
) {
  const { pdfOnly = false, max = COMMUNITY.maxPhotos } = options;
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<UploadError | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const add = useCallback(
    (picked: FileList | null) => {
      if (!picked?.length) return;
      // Copy now: the picker empties its input right after this call, and
      // that empties the browser's list too, before React runs the update.
      const chosen = Array.from(picked);
      setError(null);
      setFiles((current) => {
        const next = [...current];
        for (const file of chosen) {
          const image = !pdfOnly && IMAGE_TYPES.includes(file.type);
          const pdf = allowPdf && file.type === "application/pdf";
          if (!image && !pdf) {
            setError("type");
            continue;
          }
          if (file.size > (image ? COMMUNITY.maxPhotoBytes : COMMUNITY.maxPdfBytes)) {
            setError("size");
            continue;
          }
          // A single-file field takes the newest pick.
          if (max === 1) {
            next.splice(0, next.length, file);
            continue;
          }
          if (next.length >= max) {
            setError("tooMany");
            break;
          }
          next.push(file);
        }
        return next;
      });
    },
    [allowPdf, pdfOnly, max]
  );

  const remove = useCallback((index: number) => {
    setFiles((current) => current.filter((_, i) => i !== index));
  }, []);

  const upload = useCallback(async (): Promise<
    { path: string; name: string }[] | null
  > => {
    if (!files.length) return [];
    setError(null);
    setProgress({ done: 0, total: files.length });
    try {
      const result = await requestUploads(
        files.map((file) => ({ name: file.name, type: file.type, size: file.size })),
        allowPdf
      );
      if (!result.ok) throw new Error(result.error);
      const storage = createClient().storage.from("community-media");
      const uploaded: { path: string; name: string }[] = [];
      for (const [index, file] of files.entries()) {
        const slot = result.slots[index];
        const { error: uploadError } = await storage.uploadToSignedUrl(
          slot.path,
          slot.token,
          file,
          { contentType: file.type }
        );
        if (uploadError) throw uploadError;
        uploaded.push({ path: slot.path, name: file.name });
        setProgress({ done: index + 1, total: files.length });
      }
      return uploaded;
    } catch {
      setError("failed");
      return null;
    } finally {
      setProgress(null);
    }
  }, [files, allowPdf]);

  return { files, add, remove, upload, error, progress, clear: () => setFiles([]) };
}
