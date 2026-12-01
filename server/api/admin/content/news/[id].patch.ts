import {
  CONTENT_EDITORS,
  postPublishProblem,
  postSchema,
  type PublishStatus,
} from "../../../../../app/features/admin/content/domain/content-forms";

/**
 * PATCH /api/admin/content/news/:id {post?, status?} — the whole post and/or its status.
 * Publishing needs a title, a summary, the text and a date (a post on the site stays complete).
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const id = routeId(getRouterParam(event, "id"));
  const before = id ? await loadAdminPost(staff.db, id) : null;
  if (!before) return apiFail("Post not found.");
  const body = await readBody<{ post?: unknown; status?: string }>(event).catch(() => null);
  if (!body || (body.post === undefined && body.status === undefined))
    return apiFail("Nothing to change.");

  let fields = {
    title: before.title,
    excerpt: before.excerpt,
    body: before.body,
    publishedAt: before.publishedAt ?? "",
  };
  if (body.post !== undefined) {
    let input;
    try {
      input = await postSchema.validate(body.post, { stripUnknown: true });
    } catch (e) {
      return apiFail(e instanceof Error ? e.message : "Please check the form.");
    }
    if (input.mediaId && !(await findMedia(staff.db, input.mediaId)))
      return apiFail("That photo isn't in the library any more. Please choose another.");
    // A post on the website must stay complete.
    if ((body.status ?? before.status) === "published") {
      const problem = postPublishProblem(input);
      if (problem) return apiFail(`${problem} It's on the website, so it must stay complete.`);
    }
    const { error } = await staff.db
      .from("news_posts")
      .update({
        slug: input.slug,
        kind: input.kind,
        title: input.title,
        category: input.category,
        excerpt: input.excerpt,
        body: input.body,
        published_at: input.publishedAt || null,
        media_id: input.mediaId,
      })
      .eq("id", id);
    if (error)
      return apiFail(
        error.code === "23505"
          ? "Another post already uses that web address."
          : "We couldn't save the post just now.",
      );
    fields = input;
  }

  if (body.status !== undefined && body.status !== before.status) {
    if (!["draft", "published", "archived"].includes(String(body.status)))
      return apiFail("Choose a valid status.");
    if (body.status === "published") {
      const problem = postPublishProblem(fields);
      if (problem) return apiFail(problem);
    }
    const { error } = await staff.db
      .from("news_posts")
      .update({ status: body.status as PublishStatus })
      .eq("id", id);
    if (error) return apiFail("We couldn't change the status just now.");
  }
  await audit(
    event,
    staff,
    "content.post.update",
    "news_posts",
    id,
    { title: before.title, status: before.status },
    { title: fields.title, status: body.status ?? before.status },
  );
  return adminOk(await loadAdminPost(staff.db, id));
});
