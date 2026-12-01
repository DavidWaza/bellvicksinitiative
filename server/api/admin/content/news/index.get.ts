import {
  CONTENT_EDITORS,
  type PublishStatus,
} from "../../../../../app/features/admin/content/domain/content-forms";
import type { AdminPostSummary } from "../../../../../app/features/admin/content/domain/content-types";

/** GET /api/admin/content/news?status=&kind=&page=&pageSize= — posts, newest first. */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const q = getQuery(event);
  const status = String(q.status ?? "");
  const kind = String(q.kind ?? "");
  const { rows, info, error } = await runPaged((from, to) => {
    let query = staff.db
      .from("news_posts")
      .select("id, slug, kind, title, status, published_at, updated_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);
    if (["draft", "published", "archived"].includes(status))
      query = query.eq("status", status as PublishStatus);
    if (kind === "news" || kind === "story") query = query.eq("kind", kind);
    return query;
  }, readPaging(event));
  if (error && error.code !== "PGRST103") return apiFail("We couldn't load the posts just now.");
  const posts: AdminPostSummary[] = rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    kind: p.kind === "story" ? "story" : "news",
    title: p.title,
    status: p.status,
    publishedAt: p.published_at,
    updatedAt: p.updated_at,
  }));
  return adminOk({ posts, ...info });
});
