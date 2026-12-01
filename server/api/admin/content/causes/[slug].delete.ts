import { CONTENT_EDITORS } from "../../../../../app/features/admin/content/domain/content-forms";

/**
 * DELETE /api/admin/content/causes/:slug — removes a cause from the site (its photo stays in the
 * library). Gifts already made for it keep their record; they show the cause's web address.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const slug = String(getRouterParam(event, "slug") ?? "");
  const { data: before } = await staff.db
    .from("cause_content")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (!before) return apiFail("Cause not found. It may already have been deleted.");
  const { error } = await staff.db.from("cause_content").delete().eq("slug", slug);
  if (error) return apiFail("We couldn't delete the cause just now.");
  await audit(event, staff, "content.cause.delete", "cause_content", slug, before, null);
  return adminOk({ slug });
});
