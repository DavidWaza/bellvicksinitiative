import { CONTENT_EDITORS } from "../../../../app/features/admin/content/domain/content-forms";
import { mediaSchema } from "../../../../app/features/admin/media/domain/media-form";

/** PATCH /api/admin/media/:id {alt, showsChild, consent, credit} — a photo's details and consent. */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const id = routeId(getRouterParam(event, "id"));
  const { data: before } = id
    ? await staff.db
        .from("media")
        .select("alt, shows_child, consent, credit")
        .eq("id", id)
        .maybeSingle()
    : { data: null };
  if (!before) return apiFail("Photo not found.");
  let input;
  try {
    input = await mediaSchema.validate(await readBody(event), { stripUnknown: true });
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check the details.");
  }
  const { error } = await staff.db
    .from("media")
    .update({
      alt: input.alt,
      shows_child: input.showsChild,
      consent: input.consent,
      credit: input.credit,
    })
    .eq("id", id);
  if (error) return apiFail("We couldn't save that just now.");
  await audit(event, staff, "media.update", "media", id, before, input);
  return adminOk({ id });
});
