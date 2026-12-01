import {
  causeSchema,
  CONTENT_EDITORS,
} from "../../../../../app/features/admin/content/domain/content-forms";

/**
 * PATCH /api/admin/content/causes/:slug — one cause: wording, location, focus area, tag, order,
 * whether it's shown, status, real figures and photo. The site updates within a minute.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const slug = String(getRouterParam(event, "slug") ?? "");
  let input;
  try {
    input = await causeSchema.validate(await readBody(event), { stripUnknown: true });
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check the form.");
  }
  const { data: before } = await staff.db
    .from("cause_content")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (!before) return apiFail("Cause not found. It may have been deleted.");
  if (input.mediaId && !(await findMedia(staff.db, input.mediaId)))
    return apiFail("That photo isn't in the library any more. Please choose another.");
  const { error } = await staff.db
    .from("cause_content")
    .update({
      title: input.title,
      location: input.location,
      focus_area: input.focusArea,
      tag: input.tag,
      position: input.position,
      published: input.published,
      summary: input.summary,
      description: input.description,
      supports: input.supports
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 12),
      status: input.status || null,
      raised_kobo: input.raisedNgn === null ? null : Math.round(input.raisedNgn * 100),
      goal_kobo: input.goalNgn === null ? null : Math.round(input.goalNgn * 100),
      media_id: input.mediaId,
      updated_by: staff.userId,
    })
    .eq("slug", slug);
  if (error) return apiFail("We couldn't save the cause just now.");
  await audit(event, staff, "content.cause", "cause_content", slug, before, input);
  return adminOk({ slug });
});
