import type { ApiResponse } from "~/shared/api-response";
import type { UploadGrant, UploadPurpose } from "~/shared/uploads";

export interface FileToSend {
  /** The form field it belongs to ("photo", "photos", "photo-0"…). */
  field: string;
  blob: Blob;
}

/**
 * Sends a form's files straight to private storage (app/shared/uploads.ts): asks our server for
 * one-time links, PUTs each file, and returns the TICKET the form then sends instead of the files.
 * Returns "" when there's nothing to send. Throws an Error with a readable message on failure.
 * Shrink photos first (utils/downscale-image): smaller files upload faster on mobile data.
 */
export async function sendFiles(purpose: UploadPurpose, files: FileToSend[]): Promise<string> {
  const list = files.filter((f) => f.blob && f.blob.size > 0);
  if (!list.length) return "";

  let grant: UploadGrant;
  try {
    const res = await $fetch<ApiResponse<UploadGrant | null>>("/api/uploads", {
      method: "POST",
      body: {
        purpose,
        files: list.map((f) => ({ field: f.field, type: f.blob.type, bytes: f.blob.size })),
      },
      timeout: 20_000,
    });
    if (!res?.status || !res.data) throw new Error(res?.message || "");
    grant = res.data;
  } catch (e) {
    throw new Error(
      (e instanceof Error && e.message) || "We couldn't prepare your files for sending.",
    );
  }

  // A few at a time: quick on good connections, gentle on slow ones.
  const queue = list.map((f, n) => ({ ...f, url: grant.links[n]!.url }));
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const res = await fetch(job.url, {
        method: "PUT",
        body: job.blob,
        headers: { "content-type": job.blob.type, "x-upsert": "false" },
      }).catch(() => null);
      if (!res?.ok)
        throw new Error("A file didn't upload. Please check your connection and try again.");
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return grant.ticket;
}

/**
 * A data URL (from the cart) as a Blob, decoded directly (no fetch(), so no network or security
 * policy is involved). Null if it isn't a base64 image data URL.
 */
export function dataUrlToBlob(dataUrl: string): Blob | null {
  const m = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  try {
    const bin = atob(m[2]!);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: m[1] });
  } catch {
    return null;
  }
}
