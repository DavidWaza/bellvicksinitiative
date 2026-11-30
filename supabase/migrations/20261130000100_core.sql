-- =================================================================================================
-- Bellvicks Initiative: core schema (Phase 0). See docs/backend-architecture.md.
--
-- Rules for every table in this project:
--   * Row Level Security ON, and NO access unless a policy grants it.
--   * The public website writes through our Nuxt server with the service-role key (bypasses RLS).
--   * Staff read/write through the server AS THEMSELVES, so the policies below are the real gate.
--   * Money is bigint in the currency's minor unit (kobo for NGN).
-- =================================================================================================


-- -------------------------------------------------------------------------------------------------
-- Shared helpers
-- -------------------------------------------------------------------------------------------------

create type public.staff_role as enum (
  'owner', 'admin', 'fulfilment', 'shop_manager', 'finance', 'content_editor', 'programmes'
);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -------------------------------------------------------------------------------------------------
-- Staff (who may use the admin)
-- -------------------------------------------------------------------------------------------------

create table public.staff (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  email        text not null unique,
  full_name    text not null default '',
  role         public.staff_role not null,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  last_seen_at timestamptz
);
create trigger staff_touch before update on public.staff
  for each row execute function public.touch_updated_at();

/**
 * True when the caller is an ACTIVE staff member with one of `roles`, signed in with two-factor
 * (aal2). Read from the staff table on every call, so deactivating someone takes effect at once,
 * even while their session is still valid. SECURITY DEFINER so it can read `staff` under RLS.
 */
create or replace function public.has_role(roles public.staff_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (
       select 1 from public.staff s
       where s.user_id = auth.uid() and s.active and s.role = any (roles)
     );
$$;

/** Any active staff member (two-factor signed in). */
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role(enum_range(null::public.staff_role));
$$;

-- -------------------------------------------------------------------------------------------------
-- Audit log: every admin write. Append-only (no update/delete policy exists, for anyone).
-- -------------------------------------------------------------------------------------------------

create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid references auth.users (id) on delete set null,
  actor_email text,
  action      text not null,
  entity      text not null,
  entity_id   text,
  before      jsonb,
  after       jsonb,
  ip          text,
  at          timestamptz not null default now()
);
create index audit_log_entity_idx on public.audit_log (entity, entity_id, at desc);
create index audit_log_at_idx on public.audit_log (at desc);

-- -------------------------------------------------------------------------------------------------
-- Settings (prices, fees, switches, inbox routing). Values validated by the app on write.
-- -------------------------------------------------------------------------------------------------

create table public.settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- -------------------------------------------------------------------------------------------------
-- The Giving Shop: products, images, variants (stock), gift items
-- -------------------------------------------------------------------------------------------------

create type public.product_category as enum ('clothing', 'bags', 'home', 'stationery', 'gifts');
create type public.publish_status as enum ('draft', 'published', 'archived');

create table public.products (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name             text not null check (length(name) between 1 and 120),
  summary          text not null default '' check (length(summary) <= 200),
  description      text not null default '' check (length(description) <= 5000),
  details          text[] not null default '{}',
  category         public.product_category not null,
  price_kobo       bigint not null check (price_kobo >= 0),
  badge            text check (badge in ('New', 'Bestseller', 'Limited')),
  status           public.publish_status not null default 'draft',
  donor_name       text,
  show_donor       boolean not null default false,
  item_donation_id uuid,
  sort             integer not null default 0,
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index products_status_sort_idx on public.products (status, sort, created_at desc);
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

create table public.product_images (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products (id) on delete cascade,
  storage_path text not null,
  alt          text not null default '',
  sort         integer not null default 0,
  created_at   timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort);

/** One row per sellable option. `stock` null = unlimited; `reserved` = held by unpaid checkouts. */
create table public.product_variants (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  colour     text not null default '',
  colour_hex text check (colour_hex is null or colour_hex ~ '^#[0-9a-fA-F]{6}$'),
  size       text not null default '',
  stock      integer check (stock is null or stock >= 0),
  reserved   integer not null default 0 check (reserved >= 0),
  sku        text,
  sort       integer not null default 0,
  unique (product_id, colour, size),
  check (stock is null or reserved <= stock)
);
create index product_variants_product_idx on public.product_variants (product_id, sort);

create table public.gift_items (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name          text not null,
  quantity_text text not null default '',
  price_kobo    bigint not null check (price_kobo >= 0),
  blurb         text not null default '',
  icon          text not null default 'gift',
  tone          text not null default 'coral',
  active        boolean not null default true,
  sort          integer not null default 0,
  updated_at    timestamptz not null default now()
);
create trigger gift_items_touch before update on public.gift_items
  for each row execute function public.touch_updated_at();

-- -------------------------------------------------------------------------------------------------
-- Orders (storybook and shop) and payments
-- -------------------------------------------------------------------------------------------------

create type public.order_kind as enum ('storybook', 'shop');
create type public.order_status as enum (
  'pending', 'paid', 'in_production', 'shipped', 'delivered', 'given',
  'refunded', 'cancelled', 'abandoned'
);
create type public.line_kind as enum ('storybook', 'colouring', 'product', 'gift');

create table public.orders (
  id             uuid primary key default gen_random_uuid(),
  reference      text not null unique,
  kind           public.order_kind not null,
  status         public.order_status not null default 'pending',
  customer_name  text not null,
  customer_email text not null,
  customer_phone text not null default '',
  delivery       jsonb not null default '{}',
  notes          text not null default '',
  subtotal_kobo  bigint not null check (subtotal_kobo >= 0),
  extras_kobo    bigint not null default 0 check (extras_kobo >= 0),
  delivery_kobo  bigint not null default 0 check (delivery_kobo >= 0),
  total_kobo     bigint not null check (total_kobo >= 0),
  currency       text not null default 'NGN',
  paystack_id    text,
  paid_at        timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index orders_status_created_idx on public.orders (status, created_at desc);
create index orders_kind_created_idx on public.orders (kind, created_at desc);
create index orders_email_idx on public.orders (lower(customer_email));
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

create table public.order_lines (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  line_kind    public.line_kind not null,
  product_id   uuid references public.products (id) on delete set null,
  variant_id   uuid references public.product_variants (id) on delete set null,
  gift_item_id uuid references public.gift_items (id) on delete set null,
  title        text not null,
  quantity     integer not null check (quantity between 1 and 50),
  unit_kobo    bigint not null check (unit_kobo >= 0),
  options      jsonb not null default '{}',
  child        jsonb,
  created_at   timestamptz not null default now()
);
create index order_lines_order_idx on public.order_lines (order_id);

create table public.order_files (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  line_id      uuid references public.order_lines (id) on delete set null,
  kind         text not null check (kind in ('child_photo', 'cover')),
  storage_path text not null,
  bytes        integer,
  created_at   timestamptz not null default now(),
  deleted_at   timestamptz
);
create index order_files_order_idx on public.order_files (order_id);

create table public.order_events (
  id       bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  type     text not null,
  note     text not null default '',
  actor_id uuid references auth.users (id) on delete set null,
  at       timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, at);

/** Every Paystack webhook, once (idempotency + audit). */
create table public.payment_events (
  id          bigint generated always as identity primary key,
  provider    text not null default 'paystack',
  event       text not null,
  reference   text not null,
  payload     jsonb not null,
  received_at timestamptz not null default now(),
  unique (provider, event, reference)
);
create index payment_events_reference_idx on public.payment_events (reference);

-- -------------------------------------------------------------------------------------------------
-- Storybook questionnaires (before / without an order)
-- -------------------------------------------------------------------------------------------------

create table public.storybook_requests (
  id           uuid primary key default gen_random_uuid(),
  child_name   text not null,
  child        jsonb not null,
  parent_email text not null,
  stories      jsonb not null default '[]',
  photo_path   text,
  consent      boolean not null,
  order_id     uuid references public.orders (id) on delete set null,
  created_at   timestamptz not null default now(),
  delete_after timestamptz not null default (now() + interval '30 days')
);
create index storybook_requests_created_idx on public.storybook_requests (created_at desc);

-- -------------------------------------------------------------------------------------------------
-- Donations
-- -------------------------------------------------------------------------------------------------

create type public.donation_kind as enum ('one_off', 'pledge', 'monthly_pledge', 'monthly');
create type public.donation_status as enum (
  'pending', 'paid', 'pledged', 'followed_up', 'received', 'lapsed', 'refunded', 'abandoned'
);

create table public.donations (
  id            uuid primary key default gen_random_uuid(),
  reference     text not null unique,
  kind          public.donation_kind not null,
  status        public.donation_status not null,
  amount_minor  bigint not null check (amount_minor > 0),
  currency      text not null,
  target        text not null default 'greatest-need',
  donor_name    text not null,
  donor_email   text not null,
  message       text not null default '',
  paystack_id   text,
  paid_at       timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index donations_status_created_idx on public.donations (status, created_at desc);
create trigger donations_touch before update on public.donations
  for each row execute function public.touch_updated_at();

-- -------------------------------------------------------------------------------------------------
-- Forms, Back to School, item donations, newsletter
-- -------------------------------------------------------------------------------------------------

create type public.submission_status as enum ('new', 'in_review', 'approved', 'declined', 'closed');

create table public.form_submissions (
  id          uuid primary key default gen_random_uuid(),
  form        text not null,
  inbox       text not null,
  status      public.submission_status not null default 'new',
  name        text not null default '',
  email       text not null default '',
  payload     jsonb not null,
  assigned_to uuid references auth.users (id) on delete set null,
  notes       text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index form_submissions_form_idx on public.form_submissions (form, status, created_at desc);
create trigger form_submissions_touch before update on public.form_submissions
  for each row execute function public.touch_updated_at();

create table public.sponsorship_applications (
  id          uuid primary key default gen_random_uuid(),
  reference   text not null unique,
  form        text not null check (form in ('sponsor', 'recipient')),
  status      public.submission_status not null default 'new',
  payload     jsonb not null,
  official    jsonb not null default '{}', -- "For official use only": assessment, decision, agent, date
  assigned_to uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index sponsorship_form_idx on public.sponsorship_applications (form, status, created_at desc);
create trigger sponsorship_touch before update on public.sponsorship_applications
  for each row execute function public.touch_updated_at();

create table public.sponsorship_files (
  id             uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.sponsorship_applications (id) on delete cascade,
  field          text not null,
  storage_path   text not null,
  created_at     timestamptz not null default now()
);
create index sponsorship_files_app_idx on public.sponsorship_files (application_id);

create type public.item_donation_status as enum (
  'new', 'reviewing', 'accepted', 'collected', 'listed', 'declined'
);

create table public.item_donations (
  id             uuid primary key default gen_random_uuid(),
  reference      text not null unique,
  status         public.item_donation_status not null default 'new',
  item_name      text not null,
  payload        jsonb not null,
  contact_name   text not null,
  whatsapp       text not null,
  email          text not null default '',
  decline_reason text not null default '',
  notes          text not null default '',
  assigned_to    uuid references auth.users (id) on delete set null,
  product_id     uuid references public.products (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index item_donations_status_idx on public.item_donations (status, created_at desc);
create trigger item_donations_touch before update on public.item_donations
  for each row execute function public.touch_updated_at();

alter table public.products
  add constraint products_item_donation_fk
  foreign key (item_donation_id) references public.item_donations (id) on delete set null;

create table public.item_donation_files (
  id               uuid primary key default gen_random_uuid(),
  item_donation_id uuid not null references public.item_donations (id) on delete cascade,
  kind             text not null check (kind in ('photo', 'receipt', 'proof')),
  storage_path     text not null,
  created_at       timestamptz not null default now()
);
create index item_donation_files_idx on public.item_donation_files (item_donation_id);

create table public.newsletter_subscribers (
  id                uuid primary key default gen_random_uuid(),
  email             text not null,
  status            text not null default 'subscribed' check (status in ('subscribed', 'unsubscribed')),
  source            text not null default 'website',
  unsubscribe_token uuid not null default gen_random_uuid(),
  consented_at      timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create unique index newsletter_email_idx on public.newsletter_subscribers (lower(email));

-- -------------------------------------------------------------------------------------------------
-- Email outbox: every email the site sends, so a failed send is retried and visible.
-- -------------------------------------------------------------------------------------------------

create table public.email_outbox (
  id              uuid primary key default gen_random_uuid(),
  inbox           text,                -- which team inbox (null = a customer email)
  to_email        text not null,
  subject         text not null,
  payload         jsonb not null,      -- html, text, reply_to, attachment storage paths
  status          text not null default 'pending'
                  check (status in ('pending', 'sent', 'failed', 'delivered', 'bounced', 'delayed')),
  attempts        integer not null default 0,
  last_error      text,
  resend_id       text,
  related_type    text,
  related_id      text,
  next_attempt_at timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  sent_at         timestamptz
);
create index email_outbox_due_idx on public.email_outbox (status, next_attempt_at)
  where status in ('pending', 'failed');
create index email_outbox_related_idx on public.email_outbox (related_type, related_id);
create unique index email_outbox_resend_idx on public.email_outbox (resend_id) where resend_id is not null;
