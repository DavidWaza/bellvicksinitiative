import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { LIVE_PATHS, NOINDEX_PATHS, PRERENDER_PATHS } from "./app/shared/site-routes";

const appDir = join(import.meta.dirname, "app");

// Every `features/**/ui` directory is registered as a component root (ARCHITECTURE §9.3).
// The glob runs once at config load — adding a new `ui/` directory needs a dev-server restart.
const uiDirs = globSync("features/**/ui", { cwd: appDir });

const SITE_URL = process.env.NUXT_PUBLIC_SITE_URL ?? "https://bellvicksinitiative.org";

/** Product photos are served from Supabase Storage: @nuxt/image may only resize allowed hosts. */
const SUPABASE_HOST = (() => {
  try {
    return new URL(process.env.NUXT_SUPABASE_URL ?? "").host;
  } catch {
    return "";
  }
})();

/**
 * Security headers (Phase 7), production only (the dev server's live reload needs more freedom).
 * The Content-Security-Policy allows only our own site, plus Supabase for photos and the browser's
 * direct uploads. Inline scripts and styles are allowed because Nuxt writes its own startup data
 * and the reveal script inline on prerendered pages (no per-request nonce is possible there);
 * every external script origin is still blocked. Paystack is reached by a full-page redirect,
 * which a CSP doesn't restrict.
 */
const SUPABASE_ORIGIN = SUPABASE_HOST ? `https://${SUPABASE_HOST}` : "";
const csp = (frameAncestors: string) =>
  [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${SUPABASE_ORIGIN}`.trim(),
    "font-src 'self' data:",
    // data:/blob: = the browser reading its own in-memory images (cart photos, shrinking).
    `connect-src 'self' data: blob: ${SUPABASE_ORIGIN}`.trim(),
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${frameAncestors}`,
  ].join("; ");
const SECURITY_HEADERS = {
  "Content-Security-Policy": csp("'self'"),
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
};

/** Seconds a database-driven page is served from the cache before it's refreshed in the background. */
const LIVE_PAGE_SECONDS = 60;

/** Files still using invented demo values (shared/sample-content.ts). */
const sampleFiles = globSync("**/*.{ts,vue}", { cwd: appDir }).filter((f) =>
  readFileSync(join(appDir, f), "utf8").includes("~/shared/sample-content"),
);

export default defineNuxtConfig({
  hooks: {
    // Invented sample content: `npm run build` warns loudly; `npm run build:launch`
    // (STRICT_CONTENT=1) refuses to build, so the real launch can't ship invented facts.
    ready: (nuxt) => {
      if (nuxt.options.dev || nuxt.options._prepare || sampleFiles.length === 0) return;
      const list = `Sample (invented) content is still used in:\n  ${sampleFiles.join("\n  ")}\n`;
      if (process.env.STRICT_CONTENT === "1")
        throw new Error(`${list}Replace it with real content before the launch build.`);
      console.warn(
        `\n⚠  ${list}⚠  This build INCLUDES invented figures, quotes and names. Fine for previews; ` +
          "before going live, replace them and check with `npm run build:launch`.\n",
      );
    },
  },
  compatibilityDate: "2026-11-01",
  devServer: { port: 6300 },
  devtools: { enabled: true },

  modules: ["@nuxt/fonts", "@nuxt/image", "@nuxtjs/sitemap", "@nuxtjs/robots", "notivue/nuxt"],

  // Notivue's styles: without them its icons render huge and unpositioned.
  css: ["notivue/notification.css", "notivue/animations.css", "~/assets/css/tailwind.css"],

  vite: { plugins: [tailwindcss()] },

  components: [
    ...uiDirs.map((path) => ({
      path: `~/${path.replaceAll("\\", "/")}`,
      extensions: ["vue"],
    })),
    { path: "~/components", extensions: ["vue"], pathPrefix: false },
  ],
  imports: { dirs: ["features/**/composition"] },

  // Body + accent fonts. Fraunces (display) is self-hosted in public/fonts with its SOFT axis —
  // @nuxt/fonts cannot request that axis from Google. See tailwind.css.
  fonts: {
    families: [
      { name: "DM Sans", provider: "google", weights: [400, 500, 700], styles: ["normal"] },
      { name: "Caveat", provider: "google", weights: [500, 700], styles: ["normal"] },
    ],
    defaults: { subsets: ["latin"] },
  },

  image: {
    format: ["avif", "webp"],
    domains: SUPABASE_HOST ? [SUPABASE_HOST] : [],
    screens: { xs: 360, sm: 600, md: 960, lg: 1280, xl: 1536, "2xl": 1920 },
  },

  notivue: {
    position: "bottom-center",
    limit: 3,
    enqueue: true,
    notifications: {
      global: { duration: 5000 },
    },
  },

  site: { url: SITE_URL, name: "Bellvicks Initiative" },
  sitemap: {
    exclude: ["/_styleguide", "/admin/**", ...NOINDEX_PATHS],
    // Causes, articles and products come from the database (server/api/__sitemap__/live.get.ts).
    sources: ["/api/__sitemap__/live"],
  },
  robots: {
    disallow: ["/_styleguide", "/admin", ...NOINDEX_PATHS],
  },

  runtimeConfig: {
    // Supabase (docs/backend-architecture.md). Server only. Off until set: the site then works
    // exactly as before (email only). The SERVICE ROLE key bypasses security rules: never expose
    // it, never prefix it with NUXT_PUBLIC_.
    supabaseUrl: "",
    supabaseAnonKey: "",
    supabaseServiceRoleKey: "",
    /** Resend webhook signing secret (whsec_…): delivery updates for the email log. */
    resendWebhookSecret: "",
    // Storybook AI covers (server only). Off until NUXT_OPENAI_API_KEY is set; see server/api/storybook.
    openaiApiKey: "",
    // GPT Image 2.5 "Sunburst": the model the approved Flick samples were made with.
    openaiImageModel: "gpt-image-2.5-sunburst",
    // Storybook checkout (server only): Paystack SECRET key. Off until set.
    paystackSecretKey: "",
    /** Paystack API address. Only changed for local testing against a stand-in server. */
    paystackApiBase: "https://api.paystack.co",
    // Form emails via Resend (server only); see server/utils/email.ts for which form goes where.
    // Each inbox left empty falls back to contactEmail. Admin → Settings can override any of them
    // (owner only); these stay the fallback. The sender's domain must be verified.
    resendApiKey: "",
    storybookEmail: "",
    volunteerEmail: "",
    mentorEmail: "",
    partnerEmail: "",
    donationsEmail: "",
    /** Giving Shop orders. Empty = falls back to donationsEmail, then contactEmail. */
    shopEmail: "",
    contactEmail: "",
    emailFrom: "Bellvicks Initiative website <website@bellvicksinitiative.org>",
    public: {
      // Must match the server key being set (build AND runtime): it changes the photo consent text.
      storybookAiCovers: process.env.NUXT_PUBLIC_STORYBOOK_AI_COVERS === "1",
      // Prices, delivery fees, delivery time and AI-cover limits are NOT here: they're set in
      // the admin (Settings, table `settings`, app/shared/site-settings.ts), no redeploy needed.
      siteUrl: SITE_URL,
      // Development only: "1" shows the dashed "content needed" / "photo needed" placeholders and
      // the sections that would hold them. Off by default, so a local copy looks like the live site
      // (empty sections hidden). Never has any effect in production (useShowPlaceholders).
      showPlaceholders: process.env.NUXT_PUBLIC_SHOW_PLACEHOLDERS === "1",
      // Set once a real 1200×630 social image exists, e.g. "/images/og/default.jpg".
      ogImage: process.env.NUXT_PUBLIC_OG_IMAGE ?? "/brand/og-image.png",
    },
  },

  // Hosted on Vercel: Nitro detects it and builds Vercel functions (preset "vercel"); Vercel
  // compresses responses itself. Prerendered pages are served from Vercel's CDN.

  routeRules: {
    // Database-driven pages (home, about, causes, news, the shop): rendered on demand, cached,
    // refreshed in the background, so what staff publish appears without a deploy.
    ...Object.fromEntries(LIVE_PATHS.map((path) => [path, { isr: LIVE_PAGE_SECONDS }])),
    "/shop/**": { isr: LIVE_PAGE_SECONDS },
    "/causes/**": { isr: LIVE_PAGE_SECONDS },
    "/news/**": { isr: LIVE_PAGE_SECONDS },
    // Everything else is prerendered (the bag and checkout pages under /shop/ too: no ISR).
    ...Object.fromEntries(
      PRERENDER_PATHS.map((path) => [
        path,
        path.startsWith("/shop/") ? { prerender: true, isr: false } : { prerender: true },
      ]),
    ),
    "/_styleguide": { prerender: false, robots: false },
    // The admin (docs/backend-architecture.md §9): rendered in the browser behind a login, never
    // prerendered, never indexed, never framed by another site, never cached.
    "/admin/**": {
      ssr: false,
      prerender: false,
      robots: false,
      headers: {
        "X-Frame-Options": "DENY",
        "Content-Security-Policy": "frame-ancestors 'none'",
        "Referrer-Policy": "no-referrer",
        "Cache-Control": "no-store",
      },
    },
    "/api/admin/**": { headers: { "Cache-Control": "no-store" } },
    "/api/cron/**": { headers: { "Cache-Control": "no-store" } },
    // Old name of the storybook section.
    "/childrens-books": { redirect: { to: "/create-your-storybook", statusCode: 301 } },
  },

  $production: {
    routeRules: {
      "/**": { headers: SECURITY_HEADERS },
      // The admin: never framed at all, and no referrer leaves it.
      "/admin/**": {
        headers: {
          ...SECURITY_HEADERS,
          "Content-Security-Policy": csp("'none'"),
          "X-Frame-Options": "DENY",
          "Referrer-Policy": "no-referrer",
        },
      },
    },
  },

  typescript: { strict: true, typeCheck: false },
});
