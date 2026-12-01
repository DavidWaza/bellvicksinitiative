import { CONTENT_EDITORS } from "../../../../app/features/admin/content/domain/content-forms";
import type { AdminMedia } from "../../../../app/features/admin/media/domain/media-form";

/** GET /api/admin/media?q=&page=&pageSize= — the photo library, newest first. */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const search = String(getQuery(event).q ?? "")
    .replace(/[^\p{L}\p{N} -]/gu, "")
    .trim()
    .slice(0, 60);
  const { rows, info, error } = await runPaged((from, to) => {
    let query = staff.db
      .from("media")
      .select("id, storage_path, alt, shows_child, consent, credit, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);
    if (search) query = query.ilike("alt", `%${search}%`);
    return query;
  }, readPaging(event));
  if (error && error.code !== "PGRST103") return apiFail("We couldn't load the photos just now.");
  const items: AdminMedia[] = rows.map((m) => ({
    id: m.id,
    url: siteMediaUrl(m.storage_path),
    alt: m.alt,
    showsChild: m.shows_child,
    consent: m.consent as AdminMedia["consent"],
    credit: m.credit,
    createdAt: m.created_at,
  }));
  return adminOk({ items, ...info });
});
