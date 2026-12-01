import {
  causeCreateSchema,
  CONTENT_EDITORS,
} from "../../../../../app/features/admin/content/domain/content-forms";

/**
 * POST /api/admin/content/causes — a new cause, HIDDEN until staff fill it in and tick "Show on
 * the website". It goes at the end of the list.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  let input;
  try {
    input = await causeCreateSchema.validate(await readBody(event), { stripUnknown: true });
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check the form.");
  }
  const { data: last } = await staff.db
    .from("cause_content")
    .select("position")
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await staff.db.from("cause_content").insert({
    slug: input.slug,
    title: input.title,
    location: input.location,
    focus_area: input.focusArea,
    position: Math.min(9999, (last?.position ?? 0) + 10),
    published: false,
    updated_by: staff.userId,
  });
  if (error)
    return apiFail(
      error.code === "23505"
        ? "Another cause already uses that web address."
        : "We couldn't add the cause just now.",
    );
  await audit(event, staff, "content.cause.create", "cause_content", input.slug, null, input);
  return adminOk({ slug: input.slug });
});
