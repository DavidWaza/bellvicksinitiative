import {
  CONTENT_EDITORS,
  homeSchema,
} from "../../../../app/features/admin/content/domain/content-forms";

/**
 * PATCH /api/admin/content/home {impact, story, cacNumber} — saves the homepage's impact figures
 * and story, and the CAC number. Empty = not shown on the site. The site updates within a minute.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  let input;
  try {
    input = await homeSchema.validate(await readBody(event), { stripUnknown: true });
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check the form.");
  }
  if (input.story.mediaId && !(await findMedia(staff.db, input.story.mediaId)))
    return apiFail("That photo isn't in the library any more. Please choose another.");
  const { data: before } = await staff.db.from("content_blocks").select("key, value");
  const now = new Date().toISOString();
  const rows = [
    { key: "home.impact", value: input.impact },
    { key: "home.story", value: input.story },
    { key: "org.cac_number", value: { number: input.cacNumber } },
  ].map((r) => ({ ...r, value: r.value as never, updated_by: staff.userId, updated_at: now }));
  const { error } = await staff.db.from("content_blocks").upsert(rows, { onConflict: "key" });
  if (error) return apiFail("We couldn't save the homepage just now.");
  await audit(
    event,
    staff,
    "content.home",
    "content_blocks",
    "home",
    Object.fromEntries((before ?? []).map((b) => [b.key, b.value])),
    input,
  );
  return adminOk({ saved: true });
});
