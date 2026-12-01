import type { AdminPost } from "../../app/features/admin/content/domain/content-types";

/** One news post for the editor, or null. */
export async function loadAdminPost(db: Db, id: string): Promise<AdminPost | null> {
  const { data: p } = await db
    .from("news_posts")
    .select(
      `id, slug, kind, title, category, excerpt, body, status, published_at, media_id, updated_at, media:media_id(${MEDIA_FIELDS})`,
    )
    .eq("id", id)
    .maybeSingle();
  if (!p) return null;
  return {
    id: p.id,
    slug: p.slug,
    kind: p.kind === "story" ? "story" : "news",
    title: p.title,
    category: p.category,
    excerpt: p.excerpt,
    body: p.body,
    status: p.status,
    publishedAt: p.published_at,
    mediaId: p.media_id,
    media: mediaRef((p as unknown as { media: Parameters<typeof mediaRef>[0] }).media),
    updatedAt: p.updated_at,
  };
}
