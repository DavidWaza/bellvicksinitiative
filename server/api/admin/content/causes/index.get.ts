import { CONTENT_EDITORS } from "../../../../../app/features/admin/content/domain/content-forms";
import type { AdminCause } from "../../../../../app/features/admin/content/domain/content-types";

/**
 * GET /api/admin/content/causes — every cause (shown on the site or not), in the site's order.
 * Figures and status start empty (not shown on the site) until entered.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const { data, error } = await staff.db
    .from("cause_content")
    .select(
      `slug, title, location, focus_area, tag, position, published, summary, description, supports, status, raised_kobo, goal_kobo, media_id, updated_at, media:media_id(${MEDIA_FIELDS})`,
    )
    .order("position")
    .order("created_at")
    .limit(200);
  if (error) return apiFail("We couldn't load the causes just now.");
  const causes: AdminCause[] = data.map((row) => ({
    slug: row.slug,
    location: row.location,
    focusArea: row.focus_area,
    tag: row.tag,
    position: row.position,
    published: row.published,
    title: row.title,
    summary: row.summary,
    description: row.description,
    supports: row.supports.join("\n"),
    status: row.status ?? "",
    raisedNgn: row.raised_kobo == null ? null : row.raised_kobo / 100,
    goalNgn: row.goal_kobo == null ? null : row.goal_kobo / 100,
    mediaId: row.media_id,
    media: mediaRef((row as unknown as { media: Parameters<typeof mediaRef>[0] }).media),
    updatedAt: row.updated_at,
  }));
  return adminOk({ causes });
});
