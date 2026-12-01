import { CONTENT_EDITORS } from "../../../../../app/features/admin/content/domain/content-forms";

/** GET /api/admin/content/news/:id — one post for the editor. */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const id = routeId(getRouterParam(event, "id"));
  const post = id ? await loadAdminPost(staff.db, id) : null;
  return post ? adminOk(post) : apiFail("Post not found.");
});
