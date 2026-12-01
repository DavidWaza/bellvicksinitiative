import {
  CONTENT_EDITORS,
  postSchema,
} from "../../../../../app/features/admin/content/domain/content-forms";

/** POST /api/admin/content/news — a new post, as a DRAFT (published from the editor). */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  let input;
  try {
    input = await postSchema.validate(await readBody(event), { stripUnknown: true });
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check the form.");
  }
  if (input.mediaId && !(await findMedia(staff.db, input.mediaId)))
    return apiFail("That photo isn't in the library any more. Please choose another.");
  const { data, error } = await staff.db
    .from("news_posts")
    .insert({
      slug: input.slug,
      kind: input.kind,
      title: input.title,
      category: input.category,
      excerpt: input.excerpt,
      body: input.body,
      published_at: input.publishedAt || null,
      media_id: input.mediaId,
      status: "draft",
      created_by: staff.userId,
    })
    .select("id")
    .single();
  if (error)
    return apiFail(
      error.code === "23505"
        ? "Another post already uses that web address."
        : "We couldn't create the post just now.",
    );
  await audit(event, staff, "content.post.create", "news_posts", data.id, null, {
    title: input.title,
    slug: input.slug,
  });
  return adminOk({ id: data.id });
});
