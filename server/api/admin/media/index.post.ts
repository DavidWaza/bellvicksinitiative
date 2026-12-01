import { randomUUID } from "node:crypto";
import { CONTENT_EDITORS } from "../../../../app/features/admin/content/domain/content-forms";
import {
  MAX_MEDIA_BYTES,
  mediaSchema,
} from "../../../../app/features/admin/media/domain/media-form";

/**
 * POST /api/admin/media (multipart: photo, alt, showsChild, consent, credit) — adds a photo to
 * the library (public bucket site-media). The editor shrinks it in the browser first. The type is
 * read from the file's bytes. A photo of a child needs its consent recorded.
 */
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const parts = (await readMultipartFormData(event).catch(() => null)) ?? [];
  const field = (name: string) => parts.find((p) => p.name === name)?.data.toString("utf8") ?? "";
  let input;
  try {
    input = await mediaSchema.validate(
      {
        alt: field("alt"),
        showsChild: field("showsChild") === "true",
        consent: field("consent") || "pending",
        credit: field("credit"),
      },
      { stripUnknown: true },
    );
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check the details.");
  }
  const photo = parts.find((p) => p.name === "photo" && p.filename);
  if (!photo) return apiFail("Choose a photo to upload.");
  if (photo.data.length > MAX_MEDIA_BYTES)
    return apiFail("That photo is too large. Please use one under 4 MB.");
  const type = sniffImage(photo.data);
  if (!type) return apiFail("Please upload a JPEG, PNG or WebP photo.");

  const path = `library/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${EXT[type]}`;
  const { error: upErr } = await staff.db.storage
    .from(SITE_MEDIA_BUCKET)
    .upload(path, photo.data, { contentType: type, upsert: false, cacheControl: "31536000" });
  if (upErr) return apiFail("We couldn't upload that photo just now.");
  const { data, error } = await staff.db
    .from("media")
    .insert({
      storage_path: path,
      alt: input.alt,
      shows_child: input.showsChild,
      consent: input.consent,
      credit: input.credit,
      created_by: staff.userId,
    })
    .select("id")
    .single();
  if (error) {
    await staff.db.storage.from(SITE_MEDIA_BUCKET).remove([path]);
    return apiFail("We couldn't save that photo just now.");
  }
  await audit(event, staff, "media.add", "media", data.id, null, {
    alt: input.alt,
    showsChild: input.showsChild,
    consent: input.consent,
  });
  return adminOk({ id: data.id });
});
