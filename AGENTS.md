# AGENTS.md: Bellvicks Initiative website

Rules for anyone (human or agent) working in this repo. `ARCHITECTURE.md` is the blueprint;
this file records how and why this project departs from it, and the things that surprised us.
`docs/index.md` is the component catalogue. Don't start a second one.

## Commands

```bash
npm run dev          # http://localhost:6300
npm run format:fix   # oxfmt app
npm run lint         # oxlint app
npm run typecheck    # nuxt typecheck (vue-tsc)
npm run knip         # unused files / exports / deps
npm run build        # production build + prerender (~30s here)
npm run build:launch # same, but FAILS while invented sample content remains (run before going live)
node .output/server/index.mjs   # run a local production build (PORT=6301 to pick a port)
node scripts/contrast-report.mjs   # regenerate docs/design/contrast.md
node scripts/generate-dot-map.mjs  # regenerate the dotted world-map path
node scripts/generate-icons.mjs    # regenerate app/utils/icon-paths.ts after adding an icon
node scripts/generate-logo.mjs     # regenerate public/brand/* + favicon.ico from brand/logo-source.jpg
node scripts/generate-partner-logos.mjs  # trim/re-ink brand/partners/* into public/partners/
node scripts/generate-qr.mjs       # printable QR codes from shared/qr-codes.json (unlisted /qr/<name> pages)
```

**The loop is `oxfmt` → `oxlint` → `typecheck`, then `knip`.** There is no test suite, on purpose
(ARCHITECTURE §14). Behaviour is verified by a person in the browser.

## Adaptations from ARCHITECTURE.md (it was written for an internal dashboard)

1. **No Vuetify.** Reka UI provides the headless primitives (NavigationMenu, Dialog, Accordion,
   Progress). There is no layers.css or settings.scss, and the breakpoints are defined once, in
   `tailwind.css`: `sm 600 · md 960 · lg 1280 · xl 1536 · 2xl 1920`.
2. **One data layer: `app/features/` slices.** No `app/infra/`. Shared envelope and response
   helpers, `TODO_CONTENT`, the image type, and `ROUTES`/`SITE_INFO` live in `app/shared/`.
3. **Real SSR.** TanStack Query is dehydrated on the server and hydrated on the client
   (`plugins/vue-query.ts`). Composition roots prefetch with `onServerPrefetch(suspense)`.
   **No `<client-only>` around content.** Every public route is prerendered via `routeRules`
   (the list comes from `shared/site-routes.ts`).
4. **No auth yet.** A donor dashboard is planned. When it comes, follow ARCHITECTURE §11 exactly,
   and keep step 1: `sitemap.xml` and `robots.txt` must stay outside the gate.
5. **Supabase is the system of record** (see "Backend" below). Public slices read through HTTP
   adapters (our own `/api/public/*`, never Supabase directly) that return the `ApiResponse<T>`
   envelope. The swap point is still each slice's composition root (e.g.
   `features/site/home/composition/use-home-deps.ts`). Only the storybook's story generator still
   runs in the browser (`shared/mock.ts` gives it a short fake wait).
6. **No dev mock-auth back door, ever.**
7. **Dates:** Luxon in `Africa/Lagos` (`utils/date-formatters.ts`). **Money:**
   `formatMoney(amount, currency)` only, defaulting to NGN. Never format currency at a call site.

## The `TODO_CONTENT` convention

Impact figures, cause amounts and status, stories, testimonials, news, team names and the CAC
number are entered by staff in the admin (Phase 6). Until they are, they're `TODO_CONTENT`.
**Never invent them, and never seed the database with invented values.**

- Content fields are typed `Content<T> = T | TODO_CONTENT` (`shared/todo-content.ts`). The
  homepage's fixed copy lives in `features/site/home/infrastructure/home-copy.ts`; what staff edit
  is filled in from `GET /api/public/content` (`server/utils/site-content.ts`, shape in
  `shared/site-content.ts`) by each slice's HTTP adapter.
- Render through `<NTodo :content="x" label="…">`: the `fallback` slot (default: nothing) until
  the content is real. **No data, no section, in development too** (the owner asked for it): the
  dashed "content needed" / "photo needed" placeholders appear ONLY in development with
  `NUXT_PUBLIC_SHOW_PLACEHOLDERS=1` (`useShowPlaceholders()`; never in production). Use that
  composable, never `import.meta.dev`, for anything placeholder-related.
- Whole sections with no real content (causes, impact, story, news, testimonials, the About team)
  are hidden by `domain/home-sections.ts` (`resolveHomeVisibility`) and its siblings. **Hide sections there, in
  the application layer, not with ad-hoc `v-if`s in templates.**
- **Photos:** every image is a slot resolved by `photo(slot, stockKey, alt)` in
  `shared/photos.ts`. Until a real Bellvicks photo exists, the slot shows a **free Unsplash stock
  stand-in** (`public/images/stock/`, credited on `/credits`). To use a real photo, put the file at
  the slot path and add it to `REAL_PHOTOS` with its consent state; the stock image drops out.
  **Every child photo needs guardian consent.** `NBlobImage` won't render a `consent: "pending"`
  photo in production.
- **Stock photos are illustrative only.** Never caption one as a named or real beneficiary, and
  never put a stock face next to a testimonial or story. Story and testimonial slots pass `null`
  (no stock) on purpose.

- **No sample content remains** (Phase 6 removed `shared/sample-content.ts` and every `sample(...)`).
  The `ready` hook in `nuxt.config.ts` still guards it: `npm run build` warns and
  `npm run build:launch` fails if any file imports `~/shared/sample-content` again. Don't.

- **Form emails (Resend).** Every form posts to our server, which emails it (`server/utils/email.ts`):
  storybook questionnaires (with the photo attached, `server/api/storybook/submission.post.ts`)
  and paid orders (`checkout/verify.get.ts`, once per reference) → `NUXT_STORYBOOK_EMAIL`.
  `server/api/forms/[form].post.ts` (validated with the same yup schemas) routes each form:
  volunteer → `NUXT_VOLUNTEER_EMAIL`, mentor → `NUXT_MENTOR_EMAIL`, partner →
  `NUXT_PARTNER_EMAIL`, pledges, paid gifts, Giving Shop item donations and Back to School sponsor applications → `NUXT_DONATIONS_EMAIL`,
  the homepage sign-up by the interest chosen; contact, newsletter, Back to School recipient
  applications and anything unmatched → `NUXT_CONTACT_EMAIL`, which is also the fallback for
  any inbox left unset. Reply-To is the visitor. Browser side: `shared/form-post.ts`, which never
  pretends: if the server can't be reached it fails with "please email us at …". **Production
  doesn't read `.env`**: set these in Vercel → Settings → Environment Variables.
- **Paid storybook orders email the storybook inbox ONCE, complete** (`server/utils/storybook-order.ts`):
  totals, delivery, and per book the child's form details (gender, eyes, from, dedication, every
  answer, "inspired by") with each child's photo and each cover attached. The cart keeps a shrunk
  photo per book (`utils/downscale-image.ts`, ~100 KB); at checkout the browser uploads photos and
  covers straight to storage (Phase 5), they're filed under the order (`order_files`), and the
  email attaches them from there (Paystack metadata can't carry images). Sent by whichever comes first: `/checkout/complete`
  (verify) or the **Paystack webhook** `/api/paystack/webhook` (HMAC-SHA512 signature checked;
  covers customers who close the tab). Both send in the background (`event.waitUntil`).
  `NUXT_PAYSTACK_API_BASE` exists only to test against a local stand-in Paystack.
- **The customer gets a receipt** (`server/utils/storybook-receipt.ts`): "payment successful, thank
  you, arrives within N days" (admin → Settings, default 10, also on
  `/checkout/complete`), with the order, totals and address; replies go to the storybook inbox.
  `handlePaidOrder` sends it and the team email independently, each once (its own shared-store
  marker). The logo loads from `<site>/brand/logo-160.png`, so it needs the deployed site.
- **Never read `window.location.search` on a prerendered page's first mount.** While it hydrates,
  the router briefly replaces the address without its query string. `/checkout/complete` read it
  then, found no `?reference`, and no payment could ever be confirmed. Use `useRoute().query`.

## Backend: Supabase (being built)

The plan is `docs/backend-architecture.md` (phases 0–7); setup steps are `supabase/README.md`.

- **Phase 0 is in place:** the schema, Row Level Security, stock functions and storage buckets live
  as SQL in `supabase/migrations/` (apply in filename order, then `supabase/seed.sql`). **Never
  change the production database by hand:** add a migration.
- **Server only:** `server/utils/supabase.ts` (`serviceClient()` for the public site's own writes,
  `userClient(token)` for staff, so RLS applies). The browser never talks to Supabase.
- **Live project:** `bellvicks-initiative` (ref `weuenwszrugpddjqyrfy`, `eu-west-1`), all
  migrations applied (Phase 3's 700 and 800 on 2026-11-30); Supabase's security advisor reports no issues. Types are generated
  into `app/shared/database.types.ts`: **regenerate after every migration.**
- **New Supabase projects grant NO table access to the API roles** (only REFERENCES/TRIGGER/TRUNCATE).
  `20261130000600_grants.sql` grants the server (`service_role`) and staff (`authenticated`, still
  filtered by RLS) read/write, removes TRUNCATE (it ignores RLS) and sets the same defaults for
  future tables. Policy helpers live in the `private` schema (not exposed by the API).
- **Phase 1 (records first) is in place:** every public endpoint saves before it emails, through
  `server/utils/records.ts` (`saveRecord`, `saveRecords`, `savePrivateFile`, `markOrderPaid`,
  `markDonationPaid`, `recordPaymentEvent`). Forms → `form_submissions` (pledges → `donations`,
  newsletter → `newsletter_subscribers`); Back to School → `sponsorship_applications` + files;
  item offers → `item_donations` + files; storybook questionnaires → `storybook_requests` + photo;
  checkouts → `orders` + `order_lines` (+ photos/covers) or `donations`, as **pending**; verify/webhook
  → **paid** once (conditional update), shop orders commit stock; webhooks → `payment_events`.
  Every email is logged in `email_outbox` (sent/failed, Resend id, `related` record).
  **Records never break a request:** a failed save is logged and the email still goes; if the save
  worked but the email failed, the visitor still sees success (it's in the database).
- **Phase 2 (the admin) is in place at `/admin`** (client-rendered, never prerendered, indexed,
  framed or cached; see `routeRules`). Slices under `app/features/admin/` (`ad-` prefixes): `shell`
  (sign-in, layout nav), `overview`, `orders`, `forms`, `donations`, `activity`; shared bits in
  `app/components/admin/` (`AdPageHeader`, `AdStatusBadge`, `AdPagination`), `app/utils/admin-fetch.ts`,
  `app/utils/admin-routing.ts` (role → pages: **adding a role is a data change there**) and
  `app/middleware/admin.global.ts` (only touches `/admin`; sitemap/robots never gated).
  **Sign-in never touches Supabase from the browser:** `server/api/admin/auth/*` (password →
  TOTP set-up or code → aal2 session in httpOnly, SameSite=Strict cookies; reset/set-password
  links open `/admin/reset`). **Every admin API route starts with `requireStaff(event, roles)`**
  (`server/utils/admin-session.ts`): session (refreshed), token validated with Supabase, aal2,
  active staff row read AS the user, role, and same-origin for writes (CSRF). Queries then run
  as that staff member (`staff.db`), so RLS applies; changes call `audit(...)`. Status moves are
  shared rules in each slice's domain (`allowedMoves`, `donationMoves`), checked on the server.
  Refunds are made in Paystack and only *recorded* (finance/owner/admin).
- **Phase 3 (the shop in the database) is in place.** Products, photos, options/stock and "Give to
  a child" items live in Supabase and are managed at `/admin/products`, `/admin/gift-items` and
  `/admin/item-offers` (owner/admin/shop_manager; slices `admin/products`, `admin/gift-items`,
  `admin/item-offers`; one yup schema per form shared with `server/api/admin/*`). The site reads
  ONE `Catalogue` from `server/utils/shop-catalogue.ts`: `readCatalogue()` (fresh, for checkout)
  and `publicCatalogue()` (30 s cache) behind `GET /api/public/shop/catalogue` (CDN `s-maxage=30`).
  `/shop`, `/shop/give-to-a-child` and `/shop/<slug>` are **ISR (60 s), not prerendered**
  (`LIVE_PATHS` in `site-routes.ts`); product URLs reach the sitemap via `/api/__sitemap__/shop`.
  Without the database the shop has no products and the built-in gift list. **The invented sample
  products are gone; nothing is seeded.** Checkout: price from the DB (`checkLines`, stock
  included) → save the pending order with product/variant ids → `reserve_order_stock` (all or
  nothing) → Paystack; a failed Paystack start releases the stock (`abandonOrder`). Paying an
  order that was already abandoned still works: `commit_order_stock` takes the stock then and logs
  `stock_short` on the order if it sold out meanwhile. `abandonStaleCheckouts()`
  (`server/utils/abandoned-checkouts.ts`; run daily, and hourly via GitHub, see "Scheduled jobs")
  abandons unpaid orders after 24 h and releases their stock.
  Product photos go to the public `product-images` bucket AS the staff member, type checked by
  the file's bytes (`sniffImage`); `NUXT_SUPABASE_URL` must be set at BUILD time (it allows that
  host in `@nuxt/image`). Publishing needs a price, a photo and an option (`publishProblem`,
  checked on the server). An ordered product (or option) can only be archived: the DATABASE refuses the delete
  (`order_lines` FKs are `ON DELETE RESTRICT`, migration 800), because shop managers can't read
  orders. They get only the number, from `public.product_order_count()` (SECURITY DEFINER, role
  checked inside; Supabase's advisor warns about it, on purpose). "Create product" on an
  accepted item offer makes a DRAFT (price ₦0, donor NOT shown until staff tick it with consent)
  and copies the donor's photos. The bag (`useBag`) holds lines only (the header count costs no
  fetch); `useBagItems()` joins them with the catalogue and lists `problems`. Delivery fee:
  setting `shop.delivery_kobo` (admin → Settings).
- **Phase 4 (settings) is in place at `/admin/settings`** (owner/admin; slice `admin/settings`).
  `app/shared/site-settings.ts` lists every setting ONCE (key, kind, limits, fallback) for the
  server, the admin and the site: storybook prices, delivery fees and days, AI-cover limits, the
  shop delivery fee, and the seven email inboxes. **Prices and fees live only in the database**
  (the `NUXT_PUBLIC_*` price variables are gone): `readSettings()` (fresh: checkout, emails) and
  `publicSettings()` (30 s cache, `/api/public/settings`, no inbox addresses). Without the database
  every price is "not set", so nothing is charged. **Inboxes:** `inboxAddress(inbox)` = the
  admin's setting, else the Vercel `NUXT_*_EMAIL`, else (shop) donations, else contact. **Only the
  owner can change inboxes** (server check + database policy, migration 900). AI covers remain an
  environment switch (`NUXT_PUBLIC_STORYBOOK_AI_COVERS`): it needs the OpenAI key and changes the
  consent wording on prerendered pages.
- **Admin colours mean something.** `<AdStatusBadge>` takes a semantic `StatusTone`
  (`utils/status`): amber `attention` = waiting on someone, blue `info` = in progress, green
  `success` = done, red `danger` = refused/failed, grey `neutral` = closed. Destructive buttons
  (delete, remove, decline, cancel, refund) use `color="danger"` (light red outline); moving
  something forward uses solid `brand` green. All pairs clear 4.5:1 (lowest 5.2:1).
- **The admin stays current by itself** (`utils/admin-live.ts`). The overview and every list use
  `ADMIN_LIVE` (refetch on open, on returning to the tab, and every 15 s while visible: new orders,
  forms and offers from the website appear without reloading); editors use `ADMIN_FRESH` (no
  timer, so nothing moves while typing; forms only follow the server when saved data changed).
  Every successful admin mutation invalidates ALL `["admin", …]` queries (`MutationCache` in
  `plugins/vue-query.ts`), so the overview follows a change made on another page at once. New
  admin queries: key them under `"admin"` and spread one of the two. The browser never talks to
  Supabase, so this is polling, not Supabase Realtime. The overview's item-offer cards count every
  stage still needing someone (new + reviewing; accepted + collected), not just "new".
- **Admin lists are page-numbered** (`<AdPagination>` + `useAdminPaging()`): the server answers one
  page plus the total (`runPaged`/`readPaging` in `server/utils/paging.ts`, `{ count: "exact" }` +
  `.range()`; a page past the end falls back to page 1). Page and page size live in the address
  (`?page=2&pageSize=50`; the Activity page's emails use `emailPage`/`emailPageSize`); changing a
  filter returns to page 1. Lists use `placeholderData: keepPreviousData` so the old page stays
  while the next loads. New lists follow the same pattern (no "load more").
- **Phase 6 (content) is in place.** Staff (owner/admin/content_editor) edit at `/admin/content/home`
  (impact figures, homepage story, CAC number), `/admin/content/causes` (causes are rows: add, edit,
  hide or delete; see "Causes" below), `/admin/content/news`
  (news and stories, each with its own page `/news/<slug>`; "stories" is reserved),
  `/admin/content/people` (testimonials, team; each team member has an optional bio, migration 1300, shown on `/about` as the first paragraph plus a native `<details>` "Read full bio") and `/admin/media` (the photo library). Slices
  `admin/content` and `admin/media`; `<AdMediaPicker>` chooses library photos; every form has one
  yup schema shared with `server/api/admin/content/*`; `checkForm()` (`utils/form-check.ts`)
  shows the server's own rules beside each box. Tables (migration 1000): `media`,
  `cause_content`, `news_posts`, `testimonials`, `team_members`, `content_blocks`.
  **Consent:** a library photo marked `shows_child` is served as consent "pending" until it's
  "granted" (NBlobImage won't show it; the database refuses "not required" for a child). A photo in
  use can't be deleted (`mediaUsedBy`). Article text is plain paragraphs (no HTML from the database
  is rendered). Home, about, causes and news are ISR (60 s) and read
  `/api/public/content` (30 s cache); `/api/__sitemap__/live` lists causes, articles, products.
- **Admin content forms say where things appear.** Each section starts with `<AdWhere page place to>`
  ("Homepage · Shows in … · See it on the website", linking to an anchor such as `/#featured-story`,
  `/#impact`, `/about#registration`). The homepage form keeps unsaved edits through background
  refreshes, shows "unsaved changes" in a sticky Save bar, warns before leaving, and previews the
  featured story with the site's own `NBlobImage`. **The featured story needs a photo** (with
  consent if it shows a child) as well as the three texts before the homepage shows it:
  `storyMissing()` (admin) mirrors `resolveHomeVisibility()` (site), keep them in step. The admin
  layout renders `<NMaskDefs />` too, or masked previews show as plain rectangles.
- **Homepage news is real posts or nothing.** Until a post is published, the "Updates from the field"
  section is not rendered at all (dev included; `resolveHomeVisibility`), like the causes. News
  cards on the homepage and on `/news` open `<NPostPreview>` (native `<dialog>`: photo if any,
  date, title, summary, "Read the full story" → `/news/<slug>`).
- **Causes live in the database** (migration 1200, `cause_content`): staff add, edit, hide
  (untick "Show on the website") and delete them at `/admin/content/causes`. Each has a
  **location** (the `/causes` filter is built from the published causes' locations, so a new town
  appears by itself; `?location=` pre-filters after mount), a **focus area** (which
  `/what-we-do/<slug>` lists it, so those six pages are ISR now, not prerendered), a tag, an order
  and `published` (a new cause starts hidden; showing one needs a summary). The public shape is
  ONE type, `PublicCause` in `app/shared/causes.ts`; every slice (causes, home = first four,
  donate picker, programmes) maps it to its own read model. There is no slug list in code any
  more. Without the database the server serves `BUILT_IN_CAUSES` (the original four). A photo
  not chosen in the admin falls back to `causeImage()` (slot `/images/causes/<slug>.jpg`, stock
  by slug or focus area). Donations keep the slug: `targetLabel()`/`knownTarget()`
  (`server/utils/donation.ts`) look the title up; a deleted cause's gifts show its slug.
- **Phase 7 (hardening) is in place.**
  - **Daily job** `/api/cron/daily` (04:00 UTC, `vercel.json`, Bearer `CRON_SECRET`): first the
    housekeeping (abandoned checkouts, unclaimed uploads, email retry), then
    **reconcile** (unpaid orders/gifts from the last 48 h are checked with Paystack and completed
    if paid: `confirmPayment()` in `server/utils/payments.ts`, also used by the webhook);
    **retention** (`server/utils/retention.ts`: order photos/covers 90 days after delivered/given,
    30 after abandoned/cancelled/refunded; questionnaire photos at `delete_after`; declined item
    offers' files after 30 days; Back to School documents are kept until a policy is decided);
    **alerts** (one email to the contact inbox only when something needs a person: payments
    recovered, emails that gave up after 5 tries, paid-after-sold-out orders).
  - **`/api/health`** for an uptime monitor: `{ ok }` (503 when the database doesn't answer);
    with the cron secret it also lists which services are configured (true/false only).
  - **Security headers** (production only, `$production.routeRules` in `nuxt.config.ts`): a CSP
    allowing only our origin plus Supabase (photos, direct uploads), `nosniff`, `SAMEORIGIN`
    (admin: `DENY`, `frame-ancestors 'none'`), Permissions-Policy, HSTS. Inline scripts/styles are
    allowed (Nuxt's own on prerendered pages); external scripts are not. **A new outside service
    (analytics, an embed, a CDN) needs adding to the CSP** or it will be blocked.
  - **Exports** (`/admin/data`, owner/admin; finance gets orders and donations): CSV via
    `/api/admin/export/<kind>`, formula-injection safe (`server/utils/csv.ts`), each logged.
  - **Privacy requests** (`/admin/data`, owner/admin): `public.erase_person(email)` (migration
    1100, one transaction, role checked inside) deletes the person's messages, questionnaires,
    offers, applications, newsletter and email log, and KEEPS paid orders/gifts with personal and
    children's details removed; it returns the files, which the server removes. The log keeps a
    hash of the email, never the address.
- **Email reliability:** `retryFailedEmails()` (`server/utils/email-retry.ts`, also behind
  `/api/cron/email-retry`, `Authorization: Bearer $CRON_SECRET`, read at run time) retries failed
  emails up to 5 times with backoff. `server/api/resend/webhook.post.ts` (Svix signature, `NUXT_RESEND_WEBHOOK_SECRET`) marks
  emails delivered / bounced / delayed.
- **Bulk inserts send NULL for any key a row omits** (not the column default): give every row in
  `saveRecords` the same keys. (Colouring-book order lines were lost to this once, caught in testing.)
- **Off until configured:** without `NUXT_SUPABASE_URL` + `NUXT_SUPABASE_SERVICE_ROLE_KEY`,
  `dbEnabled()` is false and the site works exactly as before (emails only).
- **Staff security is enforced in the database too:** `public.has_role(...)` requires an active
  `staff` row AND a two-factor (`aal2`) session; deactivation is instant; the audit log is
  append-only; stock functions are callable only by the service role.
- Agreed: admin at `/admin`; stock tracked per variant; first owner `info@bellvicksinitiative.org`;
  children's photos deleted 90 days after delivery (unpaid questionnaires 30 days); refunds stay in
  the Paystack dashboard.

## Hosting: Vercel

- **Vercel builds with `npm run build`** and Nitro's `vercel` preset (detected automatically):
  prerendered pages go to the CDN, `server/api/*` become Vercel functions.
- **Scheduled jobs: the Hobby plan allows only DAILY crons** (a deploy with anything more frequent
  fails: "Hobby accounts are limited to daily cron jobs"). So `vercel.json` has ONE cron,
  `/api/cron/daily`, which also runs the frequent jobs. `.github/workflows/scheduled-jobs.yml`
  calls `/api/cron/email-retry` and `/api/cron/abandoned-checkouts` hourly for free once the
  repository secrets `SITE_URL` and `CRON_SECRET` are set (it does nothing without them). On Vercel
  Pro, more frequent Vercel crons could replace the workflow. Never add a sub-daily schedule to
  `vercel.json` on Hobby.
- **Environment variables** go in Vercel → Settings → Environment Variables (see `.env.example`).
  `NUXT_PUBLIC_*` are read at BUILD time (prices, AI covers switch): redeploy after changing them.
- **Functions don't share memory** (each request may run in a different instance). Anything the
  server must remember between requests (order photos, "order already emailed", spam and spending
  limits) goes through `server/utils/kv.ts` → **Upstash Redis** (Vercel → Storage; sets
  `KV_REST_API_URL`/`KV_REST_API_TOKEN`). Locally it falls back to memory. A startup warning in
  the Vercel logs (`server/plugins/check-store.ts`) says if it's missing. Never add a module-level
  `Map`/`Set` as server state.
- **Files never go through our server (Phase 5), so Vercel's 4.5 MB request limit doesn't apply.**
  The browser asks `POST /api/uploads` for one-time upload links (rate-limited per visitor and
  site-wide), PUTs each file straight into `private-uploads/incoming/<date>/<id>/`
  (`utils/direct-upload.ts` → `sendFiles(purpose, files)`), and the form carries a signed TICKET
  (HMAC, 2 h) instead of the files. The endpoint calls `readUploadedForm(event, purpose)` (or
  `claimUploads(ticket, purpose)`), which checks the ticket, fetches the files, reads their REAL
  type from the bytes and checks sizes (`app/shared/uploads.ts`: per-form counts, types, 10 MB a
  file), files them in their folder and deletes the holding copies. The hourly cron deletes
  anything left in `incoming/` after a day. Needs the database: without it, forms with files fail
  with "please email us". Photos are still shrunk in the browser (`shrinkPhotoForUpload`) for
  speed on mobile data. Staff product photos (admin) still go through our server (≤4 MB).
- **Function time:** 300s by default (Fluid compute), enough for AI covers. Slow work after the
  response (order emails) uses `event.waitUntil`.
- **Paystack webhook:** `https://<domain>/api/paystack/webhook` in the Paystack dashboard.
- **Security helpers (use them in every new endpoint):** `clientIp(event)` (`server/utils/client-ip.ts`) for
  every rate/spending limit: it reads Vercel's own `x-real-ip`, never the forgeable first
  `x-forwarded-for` entry. `siteOrigin(event)` (`server/utils/site-origin.ts`) for Paystack
  return addresses: only our domain, Vercel previews or localhost, else the configured site URL.
  `sendSiteEmail`/`sendCustomerEmail` clean every subject (one line, no control characters),
  accept only a plain email as reply-to, and make attachment names safe.
- **Shared-store counters are atomic** (`kvIncr` runs INCR + EXPIRE in one Lua script). The store
  holds only small markers and counters: **no files** (Phase 5). The browser shrinks AI covers
  (~900px) before keeping them in the cart and saves a lighter cart if its storage is full.

## Things that surprised us (read before changing them)

- **`--color-*: initial`.** Stock Tailwind colours render nothing, with no warning. Only the ramps
  in `tailwind.css` exist. `accent-700`, `coral-700` and `sky-700` were added because the brief's
  600 steps fail 4.5:1 for small text. See `docs/design/contrast.md` and re-run its script after
  any token change.
- **White on orange fails (2.45:1).** Solid orange and coral buttons carry dark ink.
- **A new `ui/` directory needs a dev-server restart.** The glob in `nuxt.config.ts` runs once.
- **`~/components` uses `pathPrefix: false`.** `n/badge/NSticker.vue` is `<NSticker>`, not
  `<NBadgeNSticker>`.
- **`NSheet` (Reka `DialogRoot`) renders no element,** so a `class` on it is silently dropped.
  Wrap it in a `div` to hide it at a breakpoint.
- **Scroll-reveal runs from an inline `<head>` script** (`utils/reveal-script.ts`), not from Vue.
  An earlier version revealed content only after its section hydrated; with lazily hydrated
  sections that left **blank sections on slow devices**. The head script observes every
  `[data-reveal]` / `[data-draw]` element from first paint; the `v-reveal` directive only hands
  client-created elements to the same observer (`window.__bvReveal`). Verified: with every JS
  bundle blocked, nothing stays hidden.
- **The header uses no component library.** Desktop dropdowns follow the WAI-ARIA *disclosure*
  pattern (`desktop-nav.vue`): a button with `aria-expanded` and a `v-show` panel of plain links.
  Hover opens with a mouse; a click on a hover-opened panel *pins* it (a naive toggle closed it,
  because the hover had already opened it); Esc, focus-out, outside click and route change close
  it. The mobile menu is a native `<dialog>` (`showModal()` gives the focus trap, inert background
  and Esc) with `<details>` accordions. Reka remains only for the volunteer sheet and progress bar.
- **Icons are generated SVG strings, not `@phosphor-icons/vue`.** Each Phosphor Vue component
  bundles all six weights as render code (216KB of startup JS for ~60 icons). Add an icon in
  `scripts/generate-icons.mjs` (`ICON_SOURCES`) and re-run it; `fill` is generated only for icons
  a template uses with `weight="fill"` (others fall back to regular).
- **Import `APP_TIME_ZONE` from `utils/time-zone`**, not `utils/date-formatters`: the latter pulls
  all of Luxon into whichever bundle imports it.
- **`v-reveal` uses data attributes, not classes.** A class added by `getSSRProps` caused a
  hydration mismatch on every revealed element. Content is only ever hidden under `.motion-ok`,
  which the head script adds when the user hasn't asked for reduced motion.
- **Don't put `v-reveal` above the fold.** Hiding the hero until JS ran made LCP 7.9s; without it
  LCP is 0.9s.
- **Lazy hydration (`<LazyX hydrate-on-visible>`) is used for every homepage section below the
  values cards.** Two traps were found and fixed:
  - `useId()` in a lazily hydrated component yields a different id on the client from the
    server's, which broke a label's `for`. Use static ids there (see `newsletter.vue`). `NField`
    uses `useId()`, so only use it in eagerly hydrated or client-only (sheet) content.
  - **`hydrate-on-interaction` breaks Reka menus.** The first hover or tap only hydrates; the
    mega menu and mobile sheet didn't open. The header hydrates normally.
- **The homepage hero follows `docs/inspiration/inspo-brightpath.webp`** (since 2026-12-04): a wide
  group photo in the `wave` mask (bigger column, runs into the right margin on wide screens,
  `focus` keeps both faces in the crop; preloaded: it's the LCP image), a spark doodle
  and a handwritten "Better together ♡". The Africa mask, dotted map and Abuja pin are gone from
  it (the `africa` mask and `NDotMap` remain for other pages). The photo is a stock stand-in at
  slot `/images/home/hero-children.jpg`; a real one needs guardian consent.
- **The dotted world map (`NDotMap`) must stay inline SVG on its own layer**
  (`will-change-transform`). The 948-dot path was being repainted by the animations above it,
  which dominated TBT. As an `<img>` it became the LCP element (4.9s).
- **`cv-auto` (`content-visibility: auto`) on below-the-fold sections** skips their layout until
  they're near the viewport. Don't use it on anything that paints outside its own box (the
  footer's leafy edge sits above the footer, so the footer doesn't use it).
- **Fraunces is self-hosted from `public/fonts/`** (SOFT and opsz axes; @nuxt/fonts can't request
  SOFT from Google) and preloaded in `app.vue`. DM Sans and Caveat come from @nuxt/fonts. OFL
  licence: `public/fonts/FRAUNCES-OFL.txt`.
- **npm needs `legacy-peer-deps`** (`.npmrc`): `@tanstack/vue-query` declares an optional peer on
  the Vue 2 composition-api shim.
- `status: false` arrives on HTTP 200. Every write goes through `unwrapApiResponse`.

- **`@nuxt/image` `sizes` syntax is not CSS.** Write `"xs:92vw sm:92vw md:45vw lg:560px"`. CSS
  media-query syntax, or an unprefixed `92vw`, resolves against a 1px screen and ships 1px images.
  Multiple formats need `<NuxtPicture>` (`NBlobImage` uses it); `<NuxtImg format="avif,webp">`
  generates an invalid URL.
- **Full-page screenshots blank out `cv-auto` sections** (`content-visibility` skips off-screen
  paint). Real visitors see them as they scroll. For documentation screenshots, inject
  `.cv-auto{content-visibility:visible!important}` first.
- **Measure performance on PageSpeed Insights, not this laptop.** Local Lighthouse varies wildly
  here (the same build ranged from TBT 242ms to 1,043ms). Under 4× CPU throttle the homepage now
  spends only ~0.3s in script; most remaining main-thread time is rendering (images, clip-path
  masks, dot map, shadows, header blur). If PSI on the deployed site is under 90, start there.

## Slices

| Slice | Prefix | Notes |
| --- | --- | --- |
| `features/site/shell` | `sh-` | Header (mega menu, mobile sheet), footer, floating Donate. Domain only. No server data. |
| `features/site/home` | `hm-` | Homepage. Domain, ports, adapters, application, composition, `infrastructure/home-copy.ts` (fixed copy) + HTTP adapter (admin content), `ui/hm-home/`. Causes and books here are this slice's own narrow read models. |
| `features/site/newsletter` | `nl-` | **The one shared slice.** Its `<nl-strip>` is mounted once by the default layout, so every page gets the newsletter without slices importing each other. Uses static ids (it hydrates lazily). |
| `features/site/about` | `ab-` | `/about`. Static copy in the domain; the team and CAC number come from the admin (`composition/use-about.ts`; team hidden in production until real). |
| `features/site/programmes` | `pr-` | `/what-we-do` and the six `/what-we-do/<slug>` pages. Static domain content, plus each area's causes from the database (`composition/use-related-causes.ts`; the six pages are ISR). |
| `features/site/causes` | `cs-` | `/causes` (location filter built from the causes' locations) and `/causes/<slug>`. Full ports/adapters; every cause comes from the admin (`PublicCause` → `Cause`); status and figures are TODO_CONTENT until entered. |
| `features/site/storybook` | `sb-` | `/create-your-storybook` (landing) and `/create-your-storybook/create` (8-step wizard: name, basics, questions (at least 3 answered, `MIN_ANSWERS`), photo + eye colour, from, dedication, email, pick books). **The 3 books follow the questionnaire answers, never a fixed or random set:** `domain/story-themes.ts` is the theme library (each theme says when it fits and how it uses the answers), `domain/story-templates.ts` scores them and gives every answered question (activity, pet, food, place, funny habit) a book before any answer gets a second one; siblings and pets join as sidekicks, and each book lists what it was `inspiredBy`. Classic stories (and a bedtime story for ages 1–3) only fill gaps. The photo stays in the browser (object URL) and needs a guardian-consent tick. The pick step adds books to a **cart** (`composition/use-cart.ts`: useState + localStorage, loaded after mount; its saver runs in a detached effect scope so it outlives the page). `/cart` → `/checkout` → **Paystack** (redirect to Paystack's hosted page) → `/checkout/complete`, which verifies the payment on our server (`server/api/storybook/checkout.post.ts`, `checkout/verify.get.ts`). The server recomputes every total from the price settings (admin → Settings: book, colouring book, delivery Nigeria / abroad; unset = "price coming soon", no charging); the cart reads them from `/api/public/settings` after mount (`composition/use-storybook-settings.ts`). **Optional colouring book:** each cart line can add the matching colouring book (`colouring: true`, one per copy) at the colouring-book price in Settings (₦10,000); priced again on the server and listed in the order email and receipt and sends the full order as Paystack metadata, so orders are visible in the Paystack dashboard without a database. Cart, checkout and complete are noindex and out of the sitemap. `/childrens-books` 301s here. Each book carries a `coverPrompt` (`domain/cover-prompts.ts`, matching the approved Flick samples); when the real service returns `coverUrl`, the AI cover replaces the drawn stand-in. Sample covers on the landing/home: `shared/storybook-samples.ts` + `NCoverStack` (masters in `brand/storybook/`). **AI covers** (real, not mock): `server/api/storybook/covers.post.ts` re-writes the stories server-side and draws each cover with OpenAI `gpt-image-2.5-sunburst` from the child's photo; off until `NUXT_OPENAI_API_KEY` + `NUXT_PUBLIC_STORYBOOK_AI_COVERS=1` are set (see `.env.example`). The consent text and privacy policy switch with that flag. Daily per-visitor and site-wide limits guard spending, in the shared store (the visitor's own limit is checked first, so one visitor can't use up everyone's budget). The questionnaire is checked on the server by one shared `parseStoryDraft` (domain), used by `submission.post.ts` and `covers.post.ts`. The wizard never sends the questionnaire email or the AI covers twice for the same answers (double-click guard + "already sent" key). Flick has no public API, which is why the server calls OpenAI directly. |
| `features/site/involved` | `gi-` | `/get-involved` hub plus volunteer, mentor and partner forms (yup schemas live in the domain). |
| `features/site/news` | `nw-` | `/news`, `/news/stories` and each article at `/news/<slug>` (`ui/nw-post`), all from the admin. Production shows an empty state until a post is published. |
| `features/site/contact` | `ct-` | `/contact`: details plus a message form. |
| `features/site/sponsorship` | `bs-` | **Back to School** (`/back-to-school`, `/sponsor-a-child`, `/apply`): BGAI's paper "Sponsor's Application Form" and "Recipient Application Form", digitised field for field (statements worded as printed, in `domain/sponsorship-forms.ts`). Photos (passports, document copies, shrunk in the browser) go straight to storage (direct uploads), then the form posts to `server/api/sponsorship/[form].post.ts`, which validates with the same yup schemas and emails the contact inbox with a reference number ("No.") and, for recipients, a blank "For official use only" box. Signatures are typed names, dated server-side (Lagos). |
| `features/site/shop` | `gs-` | **The Giving Shop.** Every item is **donated** by a person or organisation and the proceeds go to humanitarian work (say it boldly). Two stores: **`/shop`** (buy donated goods for yourself; products come from the database via `composition/use-shop-catalogue.ts`, added by staff at `/admin/products`) and **`/shop/give-to-a-child`** (pick, pay and the item is DONATED to a child; items from `gift_items`, managed at `/admin/gift-items`; `domain/gift-items.ts` keeps BGAI's list as the no-database fallback, DUPLICATED from the sponsorship slice and `supabase/seed.sql`: keep in step; the full kit is worked out from the active items). One bag (`composition/use-bag.ts`, localStorage) with lines `kind: "self" | "gift"`, shown as "For you" / "Given to a child"; **checkout is real (Paystack)**: `/shop/checkout` → `server/api/shop/checkout.post.ts` (prices every line from the database catalogue and reserves stock; references `BVSH-…`) → `/shop/checkout/complete` → `shop/verify.get.ts`; the webhook also handles `BVSH-`. `server/utils/shop-order.ts` emails `NUXT_SHOP_EMAIL` (falls back to donations, then contact) once and the buyer a receipt once; gift lines are marked as donated to children (no delivery). "For yourself" orders need a delivery fee (admin → Settings); gifts are always payable. **`/shop/donate-an-item`**: offer an item (photos, receipt proof or why-not, pickup/drop-off location, WhatsApp, contact name; **items must be resellable**), same yup schema in browser and `server/api/shop/donate-item.post.ts` → `NUXT_DONATIONS_EMAIL` with photos/receipt attached. Delivery/returns policies are `TODO_CONTENT`. |
| `features/site/donate` | `dn-` | `/donate`: **one-off Naira gifts are paid through Paystack** (button "Give"; `server/api/donate/checkout.post.ts`, references `BVDN-…`). **Monthly gifts are pledges** (button "Pledge", emailed; the server can still open a Paystack subscription, one plan per amount, but the page doesn't use it). The donor returns to `/donate/complete` (noindex), which verifies on our server (`donate/verify.get.ts`); the webhook also handles `BVDN-` references. `server/utils/donation.ts` sends the donations inbox one email and the donor one receipt per gift. Later monthly charges are only in the Paystack dashboard. **Other currencies are still pledges** (emailed, never charged) until Paystack approves USD; never fake a payment step. The "Give to" list loads the published causes in the browser (`useDonationTargets`); `?cause=<slug>` pre-selects one once they've loaded (an unknown slug falls back to "Where it's needed most"), and the server checks it again (`knownTarget`). |
| `features/site/legal` | `lg-` | Privacy, terms (plain-language **drafts**, flagged on the page) and `/credits`. |

Where two slices need the same small list, the list is **duplicated and both copies say so**,
rather than one slice importing another. (Causes used to be such a list; they now come from the
database through `app/shared/causes.ts`.)

Barrels export domain, query keys and port types only. Nothing inside a slice imports its own
barrel. Features don't import each other.

## Routes

`shared/site-routes.ts` is the single registry. Nav, footer, sitemap and prerender all read it.
Every route now has a real page. Cause pages (`/causes/<slug>`) and the six focus-area pages
are ISR (they read causes from the database) and reach the sitemap through
`/api/__sitemap__/live`. Unknown paths 404 through `error.vue`
(which reuses `<n-coming-soon>`).
`/_styleguide` is the dev-only design-system page: 404 in production, excluded from the sitemap,
and disallowed in robots.
