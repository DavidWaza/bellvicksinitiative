/** GET /api/public/news/:slug — one published article with its text, or 404. Cached on the CDN. */
export default defineEventHandler(async (event) => {
  const post = await readPost(String(getRouterParam(event, "slug") ?? ""));
  if (!post) {
    setResponseStatus(event, 404);
    return { status: false as const, message: "Not found", data: null };
  }
  setHeader(event, "Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=600");
  return { status: true as const, message: "", data: post };
});
