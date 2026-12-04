import type { H3Event } from "h3";
import {
  CONTENT_EDITORS,
  teamMemberSchema,
  testimonialSchema,
  type PublishStatus,
} from "../../app/features/admin/content/domain/content-forms";
import type {
  AdminTeamMember,
  AdminTestimonial,
} from "../../app/features/admin/content/domain/content-types";

/**
 * Testimonials and team members (admin → People): two short lists edited the same way, so the
 * four routes of each (list, add, save, remove) share these handlers.
 */
type Kind = "testimonials" | "team";

async function list(event: H3Event, kind: Kind) {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  if (kind === "testimonials") {
    const { data, error } = await staff.db
      .from("testimonials")
      .select("id, quote, name, role, status, sort")
      .order("sort")
      .order("created_at")
      .limit(200);
    if (error) return apiFail("We couldn't load the testimonials just now.");
    return adminOk({ items: data as AdminTestimonial[] });
  }
  const { data, error } = await staff.db
    .from("team_members")
    .select(`id, name, role, bio, status, sort, media_id, media:media_id(${MEDIA_FIELDS})`)
    .order("sort")
    .order("created_at")
    .limit(200);
  if (error) return apiFail("We couldn't load the team just now.");
  const items: AdminTeamMember[] = data.map((m) => ({
    id: m.id,
    name: m.name,
    role: m.role,
    bio: m.bio,
    status: m.status,
    sort: m.sort,
    mediaId: m.media_id,
    media: mediaRef((m as unknown as { media: Parameters<typeof mediaRef>[0] }).media),
  }));
  return adminOk({ items });
}

async function rowFrom(staff: StaffSession, kind: Kind, body: unknown) {
  if (kind === "testimonials") {
    const v = await testimonialSchema.validate(body, { stripUnknown: true });
    return {
      quote: v.quote,
      name: v.name,
      role: v.role,
      status: v.status as PublishStatus,
      sort: v.sort,
    };
  }
  const v = await teamMemberSchema.validate(body, { stripUnknown: true });
  if (v.mediaId && !(await findMedia(staff.db, v.mediaId)))
    throw new Error("That photo isn't in the library any more. Please choose another.");
  return {
    name: v.name,
    role: v.role,
    bio: v.bio,
    media_id: v.mediaId,
    status: v.status as PublishStatus,
    sort: v.sort,
  };
}

const TABLE = { testimonials: "testimonials", team: "team_members" } as const;
const WHAT = { testimonials: "testimonial", team: "team member" } as const;

async function add(event: H3Event, kind: Kind) {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  let row;
  try {
    row = await rowFrom(staff, kind, await readBody(event));
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check the form.");
  }
  const { data, error } = await staff.db
    .from(TABLE[kind])
    .insert(row as never)
    .select("id")
    .single();
  if (error) return apiFail(`We couldn't add the ${WHAT[kind]} just now.`);
  await audit(event, staff, `content.${kind}.create`, TABLE[kind], data.id, null, row);
  return adminOk({ id: data.id });
}

async function save(event: H3Event, kind: Kind) {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const id = routeId(getRouterParam(event, "id"));
  const { data: before } = id
    ? await staff.db.from(TABLE[kind]).select("*").eq("id", id).maybeSingle()
    : { data: null };
  if (!before) return apiFail(`That ${WHAT[kind]} wasn't found.`);
  let row;
  try {
    row = await rowFrom(staff, kind, await readBody(event));
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check the form.");
  }
  const { error } = await staff.db
    .from(TABLE[kind])
    .update(row as never)
    .eq("id", id);
  if (error) return apiFail("We couldn't save that just now.");
  await audit(event, staff, `content.${kind}.update`, TABLE[kind], id, before, row);
  return adminOk({ id });
}

async function remove(event: H3Event, kind: Kind) {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const id = routeId(getRouterParam(event, "id"));
  const { data: before } = id
    ? await staff.db.from(TABLE[kind]).select("*").eq("id", id).maybeSingle()
    : { data: null };
  if (!before) return apiFail(`That ${WHAT[kind]} wasn't found.`);
  const { error } = await staff.db.from(TABLE[kind]).delete().eq("id", id);
  if (error) return apiFail("We couldn't remove that just now.");
  await audit(event, staff, `content.${kind}.delete`, TABLE[kind], id, before, null);
  return adminOk({ id });
}

/** The four handlers for one list. */
export const peopleRoutes = (kind: Kind) => ({
  list: (e: H3Event) => list(e, kind),
  add: (e: H3Event) => add(e, kind),
  save: (e: H3Event) => save(e, kind),
  remove: (e: H3Event) => remove(e, kind),
});
