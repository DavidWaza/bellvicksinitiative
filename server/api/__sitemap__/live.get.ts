import {
  causePath,
  FOCUS_AREA_PATHS,
  newsPostPath,
  productPath,
} from "../../../app/shared/site-routes";

/**
 * GET /api/__sitemap__/live — database-driven pages for sitemap.xml (nuxt.config.ts
 * sitemap.sources): the focus-area pages (live, so not prerendered), the published causes,
 * published articles and published shop products.
 */
export default defineEventHandler(async () => {
  const [{ products }, { causes, posts }] = await Promise.all([publicCatalogue(), publicContent()]);
  return [
    ...FOCUS_AREA_PATHS.map((loc) => ({ loc })),
    ...causes.map((c) => ({ loc: causePath(c.slug) })),
    ...posts.map((p) => ({ loc: newsPostPath(p.slug), lastmod: p.publishedAt })),
    ...products.map((p) => ({ loc: productPath(p.slug) })),
  ];
});
