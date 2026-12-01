import { CONTENT_EDITORS } from "../../../../../app/features/admin/content/domain/content-forms";

/** DELETE /api/admin/content/news/:id — removes a post (its photo stays in the library). */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const id = routeId(getRouterParam(event, "id"));
  const before = id ? await loadAdminPost(staff.db, id) : null;
  if (!before) return apiFail("Post not found.");
  const { error } = await staff.db.from("news_posts").delete().eq("id", id);
  if (error) return apiFail("We couldn't delete the post just now.");
  await audit(
    event,
    staff,
    "content.post.delete",
    "news_posts",
    id,
    {
      title: before.title,
      slug: before.slug,
    },
    null,
  );
  return adminOk({ id });
});
