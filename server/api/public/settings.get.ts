/**
 * GET /api/public/settings — prices, fees and delivery time the public pages show (admin →
 * Settings). No inbox addresses. Cached 30 s on the server and on Vercel's CDN; checkout always
 * re-reads the database, so what's charged is never stale.
 */
export default defineEventHandler(async (event) => {
  setHeader(event, "Cache-Control", "public, max-age=0, s-maxage=30, stale-while-revalidate=300");
  return { status: true as const, message: "", data: await publicSettings() };
});
