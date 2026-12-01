/**
 * GET /api/public/content — the site's editable content (impact figures, the homepage story,
 * cause figures, published news, testimonials, team, CAC number): see server/utils/site-content.ts.
 * Published items only. Cached 30 s on the server and on Vercel's CDN.
 */
export default defineEventHandler(async (event) => {
  setHeader(event, "Cache-Control", "public, max-age=0, s-maxage=30, stale-while-revalidate=300");
  return { status: true as const, message: "", data: await publicContent() };
});
