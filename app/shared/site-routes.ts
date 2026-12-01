/**
 * Every public path the site links to. Nav, footer, sitemap and prerender rules all read this file,
 * so a link can never point at a route that does not exist. Imported by nuxt.config.ts — keep it
 * free of Nuxt auto-imports.
 */
export const ROUTES = {
  home: "/",
  about: "/about",
  whatWeDo: "/what-we-do",
  education: "/what-we-do/education",
  health: "/what-we-do/health",
  skillDevelopment: "/what-we-do/skill-development",
  sustainability: "/what-we-do/sustainability",
  community: "/what-we-do/community",
  mentorship: "/what-we-do/mentorship",
  causes: "/causes",
  storybook: "/create-your-storybook",
  storybookCreate: "/create-your-storybook/create",
  cart: "/cart",
  checkout: "/checkout",
  checkoutComplete: "/checkout/complete",
  getInvolved: "/get-involved",
  volunteer: "/get-involved/volunteer",
  becomeMentor: "/get-involved/become-a-mentor",
  partner: "/get-involved/partner-with-us",
  backToSchool: "/back-to-school",
  sponsorChild: "/back-to-school/sponsor-a-child",
  applySponsorship: "/back-to-school/apply",
  news: "/news",
  story: "/news/stories",
  contact: "/contact",
  donate: "/donate",
  donateComplete: "/donate/complete",
  shop: "/shop",
  shopBag: "/shop/bag",
  shopGive: "/shop/give-to-a-child",
  shopDonateItem: "/shop/donate-an-item",
  shopCheckout: "/shop/checkout",
  shopCheckoutComplete: "/shop/checkout/complete",
  privacy: "/privacy-policy",
  terms: "/terms",
  credits: "/credits",
  /** Unlisted printable QR codes (shared/qr-codes.json). Linked from nowhere on the site. */
  storybookQr: "/qr/storybook",
  donateQr: "/qr/donate",
} as const;

/** Focus-area slugs: /what-we-do/<slug>. The programmes slice owns their content. */
export const FOCUS_AREA_SLUGS = [
  "education",
  "health",
  "skill-development",
  "sustainability",
  "community",
  "mentorship",
] as const;
export type FocusAreaSlug = (typeof FOCUS_AREA_SLUGS)[number];

/** A Giving Shop product page. Products live in the database (admin → Products). */
export const productPath = (slug: string) => `${ROUTES.shop}/${slug}`;

/** A cause's page. Causes live in the database (admin → Causes). */
export const causePath = (slug: string) => `${ROUTES.causes}/${slug}`;
export const focusAreaPath = (slug: FocusAreaSlug) => `${ROUTES.whatWeDo}/${slug}`;

/** Private pages: prerendered, but kept out of the sitemap and search engines. */
export const NOINDEX_PATHS: string[] = [
  ROUTES.cart,
  ROUTES.checkout,
  ROUTES.checkoutComplete,
  ROUTES.donateComplete,
  ROUTES.shopBag,
  ROUTES.shopCheckout,
  ROUTES.shopCheckoutComplete,
  ROUTES.storybookQr,
  ROUTES.donateQr,
];

/** A news article's page. "stories" is taken by the stories list (the admin refuses it). */
export const newsPostPath = (slug: string) => `${ROUTES.news}/${slug}`;

/**
 * Pages whose content comes from the database: rendered on first request, then cached and
 * refreshed in the background (Vercel ISR, see nuxt.config.ts), so staff changes need no deploy.
 * Product pages (/shop/<slug>), cause pages (/causes/<slug>) and articles (/news/<slug>) are
 * covered by the same rule. The focus-area pages list their causes, so they're live too.
 */
export const FOCUS_AREA_PATHS = FOCUS_AREA_SLUGS.map((slug) => focusAreaPath(slug));
export const LIVE_PATHS: string[] = [
  ROUTES.home,
  ROUTES.about,
  ROUTES.causes,
  ROUTES.news,
  ROUTES.story,
  ROUTES.shop,
  ROUTES.shopGive,
  ...FOCUS_AREA_PATHS,
];

/** Paths prerendered at build time (the sitemap lists them all except NOINDEX_PATHS). */
export const PRERENDER_PATHS: string[] = [
  ...new Set(Object.values(ROUTES).filter((p) => !LIVE_PATHS.includes(p))),
];
