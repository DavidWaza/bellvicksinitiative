import { CONTENT_EDITORS } from "../../../../app/features/admin/content/domain/content-forms";

/** DELETE /api/admin/media/:id — removes a photo that nothing uses (file and record). */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const id = routeId(getRouterParam(event, "id"));
  const { data: row } = id
    ? await staff.db.from("media").select("storage_path, alt").eq("id", id).maybeSingle()
    : { data: null };
  if (!row) return apiFail("Photo not found.");
  const used = await mediaUsedBy(staff.db, id);
  if (used.length)
    return apiFail(`This photo is used by ${used.join(", ")}. Choose another photo there first.`);
  const { error } = await staff.db.from("media").delete().eq("id", id);
  if (error) return apiFail("We couldn't delete the photo just now.");
  await staff.db.storage.from(SITE_MEDIA_BUCKET).remove([row.storage_path]);
  await audit(event, staff, "media.delete", "media", id, { alt: row.alt }, null);
  return adminOk({ id });
});
