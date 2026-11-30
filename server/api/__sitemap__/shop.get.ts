/** GET /api/__sitemap__/shop — published product pages for sitemap.xml (nuxt.config.ts sitemap.sources). */
export default defineEventHandler(async () => {
  const { products } = await publicCatalogue();
  return products.map((p) => ({ loc: `/shop/${p.slug}` }));
});
