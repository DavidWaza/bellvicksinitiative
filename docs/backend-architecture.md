# Backend and admin dashboard: architecture plan

**Status:** proposal, awaiting approval. Nothing here is built yet.
**Scope:** a Supabase backend for the Bellvicks Initiative website, and an admin dashboard where staff upload
shop items and run everything the public site does today (orders, donations, forms, content, prices).

This plan extends `ARCHITECTURE.md` (the blueprint) and `AGENTS.md` (how this project departs from it). Where
it changes an existing rule, it says so. Section 13 lists the decisions needed from Bellvicks before building.

---

## 1. Where we are today

The public site works, but it has **no database**. Everything that "persists" today is one of:

| What | Where it lives now | Problem |
| --- | --- | --- |
| Orders (storybook, shop), donations | Paystack metadata + one email | No order list, no status, no history; a lost email is a lost order |
| Form submissions (volunteer, mentor, partner, contact, Back to School, item donations) | One email each | Same: if the inbox misses it, it's gone |
| Shop products, gift items | Code (`domain/shop-products.ts`, `gift-items.ts`) | Every change needs a developer and a redeploy |
| Prices, delivery fees, switches | `NUXT_PUBLIC_*` env vars, read at build time | Changing a price means a redeploy |
| Causes, news, impact figures, testimonials, team | Code, mostly `sample(...)` or `TODO_CONTENT` | Staff can't edit content |
| Order photos and AI covers between checkout and payment | Upstash Redis, 24 h | Fine, but size-limited and not a record |
| Rate limits, "already emailed" markers | Upstash Redis | Fine: keep these |

**The target:** Supabase becomes the system of record. Every order, donation, form and offered item is
**saved first, emailed second**. Staff manage products, content and settings in an admin dashboard. The public
site stays fast (prerendered on Vercel's CDN) and secure (the browser never talks to the database directly).

---

## 2. Principles (non-negotiable)

1. **The database is the record; email is a notification.** Every submission is written to Postgres before
   any email is sent. If email fails, nothing is lost: the admin shows it and the email is retried.
2. **The browser never talks to Supabase directly.** All reads and writes go through our Nuxt server
   (`server/api/**`), matching ARCHITECTURE §10.2 (same-origin boundary). The public site keeps its
   `ApiResponse<T>` envelope and `unwrapApiResponse` (§8.1).
3. **Defence in depth:** every endpoint checks who is calling, **and** Postgres Row Level Security (RLS)
   checks again. A bug in one layer must not open the data.
4. **The service-role key never leaves the server.** It bypasses RLS, so it is used only for public-site
   writes (orders, forms, webhooks), never for anything a staff member asks for.
5. **Children's data is the most sensitive thing we hold.** Their photos, names and answers are private by
   default, readable only by the roles that need them, through short-lived links, and deleted on a schedule.
   (Nigeria Data Protection Act 2023; guardian consent is already recorded on every photo.)
6. **Money is integers in kobo**, priced only on the server, confirmed only by Paystack (verify + webhook).
   Nothing about this changes.
7. **Feature slices stay the shape of the code** (ARCHITECTURE §9): the admin is a set of new slices, and the
   public slices switch from code/mock data to the server through their existing **swap points**.
8. **Migrate in phases.** The site keeps working after every phase; nothing is a big-bang rewrite.

---

## 3. The big picture

```
                    ┌──────────────────────────── Vercel ────────────────────────────┐
 Visitor ──HTTPS──▶ │  CDN: prerendered public pages (ISR: refreshed when staff edit)  │
                    │                                                                  │
 Visitor ──/api───▶ │  Nuxt server (Vercel functions)                                  │
                    │   server/api/public/**   catalogue, settings (cached)            │
                    │   server/api/{storybook,shop,donate,forms,…}  writes (existing)  │
                    │   server/api/paystack/webhook                                    │
 Staff ───/admin──▶ │   server/api/admin/**    the dashboard's API (staff only)        │
                    └───────┬───────────────┬───────────────┬──────────────┬──────────┘
                            │               │               │              │
                   ┌────────▼──────┐ ┌──────▼──────┐ ┌──────▼─────┐ ┌──────▼─────┐
                   │   Supabase    │ │  Paystack   │ │  Resend    │ │  Upstash   │
                   │ Postgres+RLS  │ │  payments   │ │  email     │ │  rate      │
                   │ Auth (staff)  │ │  webhooks   │ │  webhooks  │ │  limits    │
                   │ Storage       │ └─────────────┘ └────────────┘ └────────────┘
                   └───────────────┘                                  (+ OpenAI for covers)
```

- **One Nuxt app, two areas.** The public site (`/…`) stays prerendered. The admin (`/admin/…`) is
  client-rendered, never indexed, and gated by login. One repo shares the design system, types and validation
  schemas. A separate admin app can be split out later if it ever needs to be; nothing here prevents that.
- **Supabase provides:** Postgres (data), Auth (staff logins only; customers don't need accounts),
  Storage (product images, site photos, private uploads).
- **Upstash stays** for hot, short-lived counters (rate and spending limits). Everything that is a *record*
  moves to Postgres; files move to Storage.

---

## 4. Data model

Postgres, in schema `public`, created by migrations in `supabase/migrations/` (Section 10). Conventions:
`id uuid default gen_random_uuid()`, `created_at`/`updated_at timestamptz`, money as `bigint` kobo,
statuses as Postgres enums, free-form extras in `jsonb` only where the shape genuinely varies.

### 4.1 People and access

| Table | Purpose | Key columns |
| --- | --- | --- |
| `staff` | Who may use the admin, and their role | `user_id` (→ `auth.users`), `full_name`, `role` (enum, see §6), `active`, `last_seen_at` |
| `audit_log` | Every admin write, append-only | `actor_id`, `action`, `entity`, `entity_id`, `before jsonb`, `after jsonb`, `ip`, `at` |

Customers and donors do **not** get accounts. They are identified by email on their orders and donations. (A
donor dashboard is planned in AGENTS.md; it would add customer auth later without changing this model.)

### 4.2 Orders and payments (storybook, shop, give-to-a-child)

| Table | Purpose | Key columns |
| --- | --- | --- |
| `orders` | One row per checkout, any store | `reference` (unique, `BVSB-`/`BVSH-`), `kind` (`storybook`/`shop`), `status` (§4.6), `customer_name`, `customer_email`, `customer_phone`, `delivery jsonb` (address, zone), `subtotal_kobo`, `delivery_kobo`, `total_kobo`, `currency`, `paid_at`, `paystack_id` |
| `order_lines` | What was bought | `order_id`, `line_kind` (`storybook`/`colouring`/`product`/`gift`), `product_id?`, `gift_item_id?`, `title`, `quantity`, `unit_kobo`, `options jsonb` (colour, size), `child jsonb` (storybook: name, age, gender, eyes, from, dedication, answers, inspired by) |
| `order_files` | Photos and covers for an order | `order_id`, `line_id?`, `kind` (`child_photo`/`cover`), `storage_path` (private bucket), `bytes` |
| `order_events` | Timeline: paid, emailed, shipped, refunded… | `order_id`, `type`, `note`, `actor_id?`, `at` |
| `payment_events` | Every Paystack webhook, for idempotency and audit | `event_id` (unique), `reference`, `type`, `payload jsonb`, `received_at` |

- **Created at checkout** with status `pending` (before redirecting to Paystack), not after payment. This
  replaces holding photos in Upstash: they go to Storage, linked to the order.
- **Marked `paid` only** by `verify` or the webhook, with the existing checks (status, currency, exact amount).
- **Paystack metadata stays** as a second copy, so orders remain visible in the Paystack dashboard too.

### 4.3 Storybook

| Table | Purpose |
| --- | --- |
| `storybook_requests` | Each finished questionnaire (today's "New storybook" email): child details, answers, stories offered, consent flag, photo path, parent email, and `order_id` once they pay |
| (code, not DB) | Story themes and templates stay in `domain/` (they're logic, not content). The AI cover prompt stays in code too. |

### 4.4 The Giving Shop

| Table | Purpose | Key columns |
| --- | --- | --- |
| `products` | "For yourself" items | `slug` (unique), `name`, `summary`, `description`, `details text[]`, `category` (enum), `price_kobo`, `badge`, `status` (`draft`/`published`/`archived`), `donor_id?`, `item_donation_id?`, `sort` |
| `product_images` | Photos per product | `product_id`, `storage_path` (public bucket), `alt`, `sort` |
| `product_variants` | Colour/size and **stock** | `product_id`, `colour`, `colour_hex`, `size`, `stock` (int, null = unlimited), `sku` |
| `gift_items` | "Give to a child" items | `slug`, `name`, `quantity_text`, `price_kobo`, `blurb`, `icon`, `tone`, `active`, `sort` |
| `item_donations` | Offers from "Donate an item" | `reference`, `status` (§4.6), item fields, condition, receipt status, reasons, location, handover, contact fields, `resellable_confirmed`, `assigned_to`, `notes` |
| `item_donation_files` | Their photos, receipt, proof | `item_donation_id`, `kind`, `storage_path` (private bucket) |
| `donors` | People/organisations who give goods (optional credit "Donated by…") | `name`, `kind`, `contact jsonb`, `show_credit bool` |

**Stock:** at checkout, the server reserves stock in the same transaction that creates the `pending` order
(a Postgres function, so two buyers can't take the last item). Reservations expire if payment never arrives;
payment converts them. This is the main new piece of business logic in the shop.

**Accepted item donation → product:** one admin action creates a draft product from the offer, copying its
photos into the public bucket and linking `item_donation_id`. Staff then price it and publish.

### 4.5 Donations, forms, newsletter, content

| Table | Purpose |
| --- | --- |
| `donations` | One-off gifts (paid) and pledges (one-off or monthly, follow-up): `reference`, `kind`, `status`, amount, currency, cause, donor name/email, message |
| `form_submissions` | Volunteer, mentor, partner, contact, homepage sign-up: `form`, `payload jsonb`, `status`, `assigned_to`, `inbox` |
| `sponsorship_applications` | Back to School sponsor and recipient forms, digitised; includes the paper form's **"For official use only"** block as real fields (assessment, approved/declined, agent, date) |
| `sponsorship_files` | Passports, birth certificates, results (private bucket) |
| `newsletter_subscribers` | `email` (unique), `status`, `consented_at`, `unsubscribe_token`, `source` |
| `causes` | Title, location, summary, description, funding goal/raised (**real figures only**), status, image |
| `news_posts` | Title, slug, body (Markdown), cover image, `published_at`, status |
| `testimonials`, `team_members`, `impact_stats` | The content AGENTS.md lists as `TODO_CONTENT`/`sample(...)` today |
| `media` | Site photo library: `storage_path`, `alt`, **`shows_child`**, **`consent`** (`granted`/`pending`/`not_required`), `credit` |
| `settings` | Typed key/value (§4.7) |
| `email_outbox` | Every email the site sends (§7): to, inbox, subject, payload, status, attempts, Resend id, last error |

### 4.6 Status workflows (enums)

```
orders:          pending → paid → in_production → shipped → delivered
                    │        └→ refunded / cancelled
                    └→ abandoned (no payment within 24 h)
                 (gift lines skip shipping: paid → given)
item_donations:  new → reviewing → accepted → collected → listed      (→ product)
                          └→ declined (with reason)
donations:       pledged → followed_up → received | lapsed
                 paid (one-off via Paystack) → refunded
forms / sponsorship:  new → in_review → approved | declined | closed
```

Every status change writes an `order_events` / `audit_log` row: who, when, from, to.

### 4.7 Settings (replacing build-time env prices)

One table, validated on write by a yup schema shared with the server:

| Group | Keys |
| --- | --- |
| Storybook | `storybook.price_kobo`, `storybook.colouring_price_kobo`, `storybook.delivery_nigeria_kobo`, `storybook.delivery_abroad_kobo`, `storybook.delivery_days`, `storybook.ai_covers_enabled`, `storybook.covers_per_visitor`, `storybook.covers_per_day` |
| Shop | `shop.products_live`, `shop.delivery_kobo`, `shop.delivery_policy`, `shop.returns_policy` |
| Donations | `donate.presets` (per currency), `donate.min_online_kobo`, `donate.max_online_kobo` |
| Email routing | `email.inbox.storybook`, `.volunteer`, `.mentor`, `.partner`, `.donations`, `.shop`, `.contact` |
| Site | Homepage section visibility, contact details, social links |

**What stays in environment variables** (secrets and infrastructure, never in the database): Supabase keys,
Paystack secret key, Resend key, OpenAI key, Upstash credentials, site URL.

---

## 5. Storage (files)

| Bucket | Access | Contents |
| --- | --- | --- |
| `product-images` | **Public read** (CDN) | Shop product photos, gift item images |
| `site-media` | Public read, written by staff | News covers, cause images, team photos. A photo with `shows_child = true` is only usable once `consent = granted` (same rule `NBlobImage` enforces today). |
| `private-uploads` | **Private**: staff only, via signed links that expire in about 5 minutes | Children's photos, AI covers, receipts, item-donation photos, passports, birth certificates, results |

**Uploads go straight to Storage with signed upload URLs.** The browser asks our server for a one-time upload
link, uploads the file directly to Supabase, then submits the form with the file path. This removes Vercel's
4.5 MB request limit from every form, retires the size budgets and the shrinking workarounds (we'd still
shrink photos, but only to save bandwidth), and keeps files out of Upstash. The server checks the file type
and size before linking it to a record.

**Retention** (a scheduled job, §8):

- Children's photos and AI covers: deleted **N days after an order is delivered** (proposed 90), or 30 days
  after a questionnaire that never became an order.
- Sponsorship documents: kept while the application is active, then per Bellvicks' records policy (to decide).
- Declined item-donation photos: 30 days.

---

## 6. Admin authentication and roles

### 6.1 Login

- **Supabase Auth, email + password, with mandatory two-factor (TOTP)** for every staff account. Admin API
  routes require an `aal2` session (password and code), not just a password.
- **No public sign-up.** The owner invites staff from the dashboard (Supabase invite email). Deactivating a
  staff row locks them out immediately, even with a valid session.
- Session in **httpOnly cookies** (the `@nuxtjs/supabase` module, with its auto-redirect off so our own
  middleware decides). Sessions are short-lived and refreshed; sign-out revokes them.
- Login attempts are rate-limited (Supabase's limits, plus our `clientIp` limit on our endpoints).

### 6.2 Roles

| Role | Can |
| --- | --- |
| `owner` | Everything, including staff and roles, settings, refunds, deleting records |
| `admin` | Everything except managing staff |
| `fulfilment` | Storybook and shop orders: view (including children's photos), update status, print, mark shipped |
| `shop_manager` | Products, gift items, item donations, stock |
| `finance` | Orders and donations (read), refunds, exports, pledges follow-up |
| `content_editor` | Causes, news, testimonials, team, impact figures, media library |
| `programmes` | Volunteer, mentor and partner forms; Back to School applications and their official-use block |

A person can have one role (simple). If Bellvicks needs combinations, `staff.roles` becomes an array; nothing
else changes.

### 6.3 Enforcement (three layers)

1. **Route gate (UI):** `app/middleware/auth.global.ts`, built exactly per ARCHITECTURE §11. Step 1 exempts
   `sitemap.xml`/`robots.txt`. It only guards `/admin/**`; every public route stays open. Role → allowed
   prefixes lives in a data map (`app/utils/admin-routing.ts`), so adding a role is a data change.
2. **API gate:** every `server/api/admin/**` handler starts with `const staff = await requireStaff(event,
   ["fulfilment", "admin"])`. It verifies the session, `aal2`, an `active` staff row and the role. It then
   makes a Supabase client **as that user**, so RLS applies to everything that follows.
3. **Database (RLS):** every table has RLS on with **no** default access. Policies call
   `public.has_role(...)`, which reads the caller's row in `staff` on every query (so deactivation is
   instant, with no stale role in a token) and requires a two-factor (`aal2`) session. Example:
   `order_files` is readable only by `owner`, `admin`, `fulfilment`. `audit_log` is insert-only for staff,
   read-only for `owner`/`admin`, and never updatable or deletable. (Built in Phase 0:
   `supabase/migrations/20261130000200_security.sql`.)

---

## 7. How the public site's flows change

The visitor-facing behaviour stays the same; what happens behind each flow changes.

| Flow | Today | With the backend |
| --- | --- | --- |
| Storybook questionnaire | Email with photo | Photo → `private-uploads` (signed upload); row in `storybook_requests`; email via outbox (§7.1) |
| Storybook / shop checkout | Paystack metadata; photos/covers held in Upstash | `orders` + `order_lines` (`pending`) + `order_files` in Storage; stock reserved (shop); then Paystack. Prices read from `settings`, not env |
| Payment confirmed | Verify/webhook → email once (Upstash marker) | Verify/webhook → `orders.status = paid` in one transaction (idempotent on `reference` and `payment_events.event_id`) → outbox emails. The marker becomes the order's status |
| Donation | Paystack / pledge email | `donations` row, then the same |
| Forms (volunteer, contact, sponsorship, item donation) | Email | Row first, files to Storage, then email via outbox |
| Shop catalogue | Code (`sample(...)`) | `products` (published only), served by cached `server/api/public/catalogue` |
| Causes, news, content | Code / `TODO_CONTENT` | Tables, same cached pattern |

### 7.1 Email outbox (reliability)

`sendSiteEmail` gains a durable path: the request **inserts into `email_outbox`** inside the same transaction
as the record, then tries to send immediately (in `event.waitUntil`). A scheduled job retries anything not sent
(backing off over hours), and a **Resend webhook** records delivered / bounced / delayed. The admin then shows
email status per order and form, so a bounced storybook inbox is visible in the dashboard, not only in Resend.
**Routing** reads `settings.email.inbox.*`, falling back to env, then to the contact inbox (today's rule).

### 7.2 Keeping the public site fast

- Public pages stay **prerendered**. Catalogue and content pages (`/shop/**`, `/causes/**`, `/news/**`, home)
  use **Vercel ISR**: served from the CDN, regenerated when staff publish a change (on-demand revalidation
  from the admin's "Publish" action), with a time-based fallback.
- `server/api/public/**` handlers are cached (`defineCachedEventHandler`, short TTL plus stale-while-revalidate).
- Prices are read on the server **at checkout** from `settings`, so a price change takes effect at once for
  charging, and pages update on revalidation. **No more redeploying to change a price.**
- New product pages don't need a deploy: `/shop/<slug>` renders on first request, then caches.

---

## 8. Scheduled jobs and integrations

| Job | Runs | Does |
| --- | --- | --- |
| Email outbox retry | Every 10 min (Vercel Cron → protected `server/api/cron/*`) | Resends failed/pending emails with backoff; alerts after N failures |
| Abandoned checkouts | Hourly | `pending` orders older than 24 h → `abandoned`; releases stock reservations |
| Paystack reconcile | Daily | Verifies any `pending` order Paystack shows as paid (missed webhook) |
| Retention | Daily | Deletes children's photos and covers past their window (§5); logs what it deleted |
| Pledge reminders | Weekly | Lists pledges awaiting follow-up for finance |

Cron routes are protected by a secret header (`CRON_SECRET`), never public.

**Webhooks in:** Paystack (existing, now also writes `payment_events`) and Resend (delivery status). Both
verify signatures.

---

## 9. The admin dashboard

### 9.1 Placement and rendering

- Lives at **`/admin`** in this app. `routeRules: { "/admin/**": { ssr: false, robots: false } }`: client
  rendered (fine behind a login), never prerendered, never indexed, disallowed in robots, excluded from the
  sitemap. Its own layout (`layouts/admin.vue`: sidebar, top bar, signed-in user, role badge).
- Login at `/admin/login` (`meta.auth = false`), with the 2FA step at `/admin/login/verify`.

### 9.2 Screens

| Area | Screens | Main actions |
| --- | --- | --- |
| **Overview** | Today and this week: paid orders, revenue, gifts to children, new forms, offers awaiting review, email failures | Jump to anything needing attention |
| **Orders** | List (filter by store, status, date; search by reference, name, email) → detail | Order timeline; storybook child details, photo and cover (signed links), colouring books; status changes; print packing slip; resend customer receipt; refund (finance/owner, with confirmation); export CSV |
| **Storybook** | Questionnaires (not yet ordered), settings | Prices, delivery fees, delivery days, colouring price, AI covers on/off and daily limits |
| **Shop: products** | Grid/list → editor | Create/edit, drag-and-drop photos (upload, reorder, alt text), variants and stock, price, category, badge, donor credit; preview; publish/unpublish; archive |
| **Shop: gift items** | List → editor | Edit name, price, blurb, icon; activate/deactivate; order |
| **Shop: item donations** | Pipeline board (New → Reviewing → Accepted → Collected → Listed / Declined) | View photos and receipt; message donor on WhatsApp (link); decline with reason; **convert to product** |
| **Donations** | Gifts and pledges | Mark pledge followed up/received; refunds; export |
| **Forms** | Inbox per form type | Assign, status, notes; email reply (opens mail client, or sends via Resend with a log) |
| **Back to School** | Sponsor and recipient applications | The digital "For official use only" block: assessment, approve/decline, agent, date; view documents |
| **Content** | Causes, news, testimonials, team, impact figures, homepage sections | Rich editing, publish/unpublish (triggers revalidation); replaces `sample(...)` and `TODO_CONTENT` with real values |
| **Media** | Photo library | Upload, alt text, "shows a child" + consent status (photos without consent can't be published) |
| **Newsletter** | Subscribers | Export, unsubscribe |
| **Settings** | Prices, fees, switches, inbox routing, contact details | Validated forms; every change audited |
| **Staff** (owner) | Staff list | Invite, change role, deactivate, reset 2FA |
| **Activity** | Audit log, email log | Filter by person, record, date |

### 9.3 Code shape (follows ARCHITECTURE §9)

```
app/features/admin/
  shell/            ad-shell-      layout, sidebar, role-aware nav
  overview/         ad-overview-
  orders/           ad-orders-     (list + detail = a slice group if needed)
  products/         ad-products-
  gift-items/       ad-gifts-
  item-donations/   ad-itemdon-
  donations/        ad-donations-
  forms/            ad-forms-
  sponsorship/      ad-bts-
  content/          ad-content-    (causes, news, testimonials, team, impact)
  media/            ad-media-
  settings/         ad-settings-
  staff/            ad-staff-
  activity/         ad-activity-
```

Each slice: `domain/` (types, status labels, yup schemas shared with `server/api/admin/**`), `ports/`,
`adapters/` (TanStack Query hooks, keys hanging off one `adminKeys` root), `application/` (use cases),
`composition/`, `infrastructure/services/*-http-adapter.ts` (calls `/api/admin/**`), `ui/`. Every write uses
`unwrapApiResponse`. Lists use server-side pagination (keyset, ~25 per page) with filters in the URL.

**Shared admin components** go in `app/components/n/` only if the public site could use them too; otherwise in
`app/components/admin/` (data table, status pill, file uploader, confirm dialog, empty states). They are
catalogued in `docs/index.md`.

### 9.4 Server code shape

```
server/
  utils/
    supabase.ts        serviceClient() (service role, public writes only)
                       userClient(event) (the staff member's session, RLS applies)
    require-staff.ts   session + aal2 + active + role check → { user, role, db }
    audit.ts           audit(event, action, entity, id, before, after)
    outbox.ts          queueEmail(...) + sendPending(...)
    storage.ts         signedUploadUrl(), signedReadUrl(), moveToPublic()
  api/
    public/            catalogue, product, causes, news, settings (cached, published data only)
    admin/             one folder per admin slice, all through requireStaff()
    cron/              outbox, abandoned, reconcile, retention (CRON_SECRET)
    uploads/           sign.post.ts (public forms: one-time upload links, type/size checked)
    (existing)         storybook/, shop/, donate/, forms/, sponsorship/, paystack/ → rewired to the DB
supabase/
  migrations/          SQL, one per change, reviewed like code
  seed.sql             dev data (sample products, gift items from BGAI's list, settings defaults)
  config.toml
app/shared/database.types.ts   generated: `supabase gen types typescript`
```

The existing security helpers stay mandatory in every new endpoint: `clientIp`, `siteOrigin`, email header
hygiene, atomic `kvIncr` for limits.

---

## 10. Environments, migrations and deployment

| Environment | Supabase | Vercel | Paystack |
| --- | --- | --- | --- |
| Local | Supabase CLI (`supabase start`, Docker) | `npm run dev` | Stand-in or test keys |
| Preview | A **separate** "staging" Supabase project | Preview deployments | Test keys |
| Production | Production project | Production | Live keys |

- **Migrations are code:** SQL in `supabase/migrations/`, applied by the CLI. Never edit the production schema
  by hand in the dashboard. RLS policies live in the same migrations.
- **Types are generated** after each migration and committed, so TypeScript catches drift.
- **New environment variables:** `NUXT_SUPABASE_URL`, `NUXT_SUPABASE_ANON_KEY` (safe to expose),
  `NUXT_SUPABASE_SERVICE_ROLE_KEY` (**server only**), `CRON_SECRET`, `NUXT_RESEND_WEBHOOK_SECRET`,
  `NUXT_REVALIDATE_TOKEN`. The `NUXT_PUBLIC_*` price variables are **removed** once Phase 4 lands.
- **Region:** the closest available to Nigeria. Supabase had no African region at the time of writing (check
  when creating the project); London (`eu-west-2`) is the likely choice.
- **Plan:** Supabase **Pro** is strongly recommended for production. Free projects are paused after a week
  without activity and have no daily backups. Pro adds daily backups, image transformations for product
  photos, and optional point-in-time recovery.

---

## 11. Security checklist

- RLS on every table, default deny; a CI check (`supabase db lint` + a test script) fails if any table has RLS
  off.
- Service-role key only in `server/utils/supabase.ts`, only for public writes and cron. A lint rule forbids
  importing it elsewhere.
- Staff: invite-only, mandatory 2FA, deactivation is instant, roles least-privilege, every write audited
  (append-only log).
- Admin API: `requireStaff` on every route; same-origin check on state-changing requests (CSRF); yup
  validation shared with the UI; IDs are UUIDs (not guessable).
- Files: type and size checked server-side; private bucket for anything personal; signed read links about
  5 minutes; filenames never trusted.
- Payments: unchanged guarantees (server pricing, verify + signed webhook, exact amount and currency,
  idempotent on reference and event id); refunds limited to `finance`/`owner`, confirmed, audited.
- Headers: a Content-Security-Policy for `/admin` (and, later, the public site), `X-Frame-Options: DENY` for
  `/admin`, HSTS.
- Children's data: private by default, minimum roles, retention job, consent stored with the photo, deletion
  on request (an admin action that removes a family's data and logs it).
- Backups: Supabase daily backups (Pro), plus a periodic export of orders, donations and applications.
- Monitoring: Vercel logs + Supabase logs; alerts on webhook failures, outbox failures and repeated login
  failures.

---

## 12. Delivery phases

Each phase ends with the loop (`oxfmt` → `oxlint` → `typecheck` → `knip`), a production build, an end-to-end
check in the browser, and AGENTS.md updated. Order matters: **records first** (nothing lost), then the admin,
then content.

| Phase | Delivers | Visible result |
| --- | --- | --- |
| **0. Foundation** | Supabase projects (staging, production), CLI, first migration (core tables + RLS), generated types, `server/utils/supabase.ts`, env vars | Nothing visible; database ready |
| **1. Records first** | Every order, donation, form and item donation is saved to the DB before emailing; email outbox + retry cron; Paystack `payment_events`; Resend webhook | Nothing is ever lost to a failed email |
| **2. Admin shell + auth** | Staff login with 2FA, roles, global middleware, admin layout, Overview, **Orders** (list/detail/status), **Forms**, **Donations**, Activity log | Staff can see and manage everything that comes in |
| **3. Shop in the database** | Products, variants/stock, gift items, product image uploads, item-donation pipeline + "convert to product", public catalogue API + ISR; `shop-products.ts` sample data retired | Staff upload items; they appear on the site without a deploy |
| **4. Settings** | Prices, fees, switches and inbox routing in the admin; `NUXT_PUBLIC_*` price variables removed | Price changes without a redeploy |
| **5. Direct uploads** | Signed upload URLs for every public form; photos and covers in Storage; Upstash no longer holds files | No more 4.5 MB limits; bigger orders safe |
| **6. Content** | Causes, news, testimonials, team, impact figures, homepage sections, media library with consent | `sample(...)`/`TODO_CONTENT` replaced by real, staff-edited content; `npm run build:launch` passes |
| **7. Hardening** | Retention job, reconcile job, CSP headers, monitoring/alerts, backup export, data-deletion action | Production-ready |

Phases 1–2 are the highest value (no lost orders, staff visibility). Phases 3–4 deliver the "upload items"
request. Phases 5–7 are scale and polish.

---

## 13. Decisions needed from Bellvicks

1. **Staff and roles:** who needs access, and which role each person has (§6.2)? Is one role per person enough?
2. **Admin location:** `/admin` on the main domain (recommended), or a subdomain such as `admin.bellvicksinitiative.org`?
3. **Supabase plan:** Pro for production (recommended, about US$25/month), plus a free staging project?
4. **Retention:** how long to keep children's photos after delivery (proposed 90 days), questionnaires that
   never became orders (30 days), and Back to School documents?
5. **Stock:** should shop products track quantity ("2 left") and block overselling, or is every item one-of-a-kind?
6. **Donor credit:** show "Donated by …" on products (with permission)?
7. **Refunds:** should finance be able to refund from the admin (via Paystack), or keep refunds in the Paystack
   dashboard only?
8. **Email replies:** answer forms from the admin (sent and logged via Resend), or from cPanel webmail as now?
9. **Content scope for Phase 6:** which content should staff edit first (causes, news, impact figures,
   testimonials, team)?
10. **Upstash:** keep it for rate limits (recommended: fast and already set up), or fold limits into Postgres
    to have one less service?

---

## 14. What changes in AGENTS.md when this is built

- **Adaptation 5 ("No backend yet")** is replaced by: "Supabase is the system of record. Public slices read
  through `server/api/public/**`, write through their existing endpoints, which save to Postgres first."
- **Adaptation 4 (auth):** the global gate exists for `/admin/**`, per ARCHITECTURE §11.
- **Form emails:** routing reads `settings`, falling back to env vars; emails go through the outbox.
- **Prices:** no longer `NUXT_PUBLIC_*`; read from `settings` at checkout.
- **Slices table:** adds the `admin/*` slices (`ad-` prefixes).
- **Hosting:** Supabase env vars, cron, revalidation token; Upstash for limits only.
