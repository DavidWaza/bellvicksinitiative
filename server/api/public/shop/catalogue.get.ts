/**
 * GET /api/public/shop/catalogue — The Giving Shop's published products, "Give to a child" items
 * and delivery fee (server/utils/shop-catalogue.ts). Public data only. Cached on the server for
 * 30 s and on Vercel's CDN (s-maxage), so a busy shop barely touches the database; staff changes
 * show within about a minute.
 */
export default defineEventHandler(async (event) => {
  setHeader(event, "Cache-Control", "public, max-age=0, s-maxage=30, stale-while-revalidate=300");
  return { status: true as const, message: "", data: await publicCatalogue() };
});
