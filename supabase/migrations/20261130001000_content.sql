-- =================================================================================================
-- Phase 6: the site's content, edited in the admin (docs/backend-architecture.md §4, §5).
--   media           the photo library (public bucket site-media) with CONSENT: a photo showing a
--                   child is only shown on the site once its guardian consent is "granted".
--   cause_content   the four causes' wording, status, real funding figures and photo. A cause
--                   with no row uses the wording in the code (adding causes stays a code change).
--   news_posts      news and stories, each with its own article page.
--   testimonials, team_members
--   content_blocks  small single pieces: impact figures, the homepage story, the CAC number.
-- Nothing is invented: every figure starts empty, and the site hides what isn't filled in yet.
-- Staff read everything; owners, admins and content editors change it. The public site reads
-- through our server (service role), published items only.
-- =================================================================================================

create table public.media (
  id           uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  alt          text not null default '' check (length(alt) <= 300),
  shows_child  boolean not null default false,
  consent      text not null default 'pending' check (consent in ('granted', 'pending', 'not_required')),
  credit       text not null default '' check (length(credit) <= 200),
  width        integer,
  height       integer,
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- A photo of a child can never be "consent not required".
  check (not (shows_child and consent = 'not_required'))
);
create index media_created_idx on public.media (created_at desc);
create index media_created_by_idx on public.media (created_by);
create trigger media_touch before update on public.media
  for each row execute function public.touch_updated_at();

create table public.cause_content (
  slug        text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title       text not null default '' check (length(title) <= 120),
  summary     text not null default '' check (length(summary) <= 300),
  description text not null default '' check (length(description) <= 5000),
  supports    text[] not null default '{}',
  status      text check (status in ('active', 'closing_soon', 'funded', 'upcoming')),
  raised_kobo bigint check (raised_kobo >= 0),
  goal_kobo   bigint check (goal_kobo > 0),
  media_id    uuid references public.media (id) on delete set null,
  updated_by  uuid references auth.users (id) on delete set null,
  updated_at  timestamptz not null default now()
);
create index cause_content_media_idx on public.cause_content (media_id);
create index cause_content_updated_by_idx on public.cause_content (updated_by);
create trigger cause_content_touch before update on public.cause_content
  for each row execute function public.touch_updated_at();

create table public.news_posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind         text not null default 'news' check (kind in ('news', 'story')),
  title        text not null check (length(title) between 1 and 160),
  category     text not null default '' check (length(category) <= 40),
  excerpt      text not null default '' check (length(excerpt) <= 300),
  body         text not null default '' check (length(body) <= 20000),
  media_id     uuid references public.media (id) on delete set null,
  status       public.publish_status not null default 'draft',
  published_at date,
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index news_posts_status_idx on public.news_posts (status, published_at desc);
create index news_posts_media_idx on public.news_posts (media_id);
create index news_posts_created_by_idx on public.news_posts (created_by);
create trigger news_posts_touch before update on public.news_posts
  for each row execute function public.touch_updated_at();

create table public.testimonials (
  id         uuid primary key default gen_random_uuid(),
  quote      text not null check (length(quote) between 1 and 600),
  name       text not null check (length(name) between 1 and 80),
  role       text not null default '' check (length(role) <= 80),
  status     public.publish_status not null default 'draft',
  sort       integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger testimonials_touch before update on public.testimonials
  for each row execute function public.touch_updated_at();

create table public.team_members (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(name) between 1 and 80),
  role       text not null default '' check (length(role) <= 80),
  media_id   uuid references public.media (id) on delete set null,
  status     public.publish_status not null default 'draft',
  sort       integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index team_members_media_idx on public.team_members (media_id);
create trigger team_members_touch before update on public.team_members
  for each row execute function public.touch_updated_at();

create table public.content_blocks (
  key        text primary key check (key in ('home.impact', 'home.story', 'org.cac_number')),
  value      jsonb not null,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
create index content_blocks_updated_by_idx on public.content_blocks (updated_by);
create trigger content_blocks_touch before update on public.content_blocks
  for each row execute function public.touch_updated_at();

-- Security: RLS forced, nothing for anonymous visitors; staff read, content roles write -------------
do $$
declare t text;
begin
  foreach t in array array['media', 'cause_content', 'news_posts', 'testimonials', 'team_members', 'content_blocks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to service_role, authenticated', t);
    execute format('revoke truncate, trigger, references on public.%I from authenticated', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (private.is_staff())',
      t || '_read', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (private.has_role(''{owner,admin,content_editor}''))',
      t || '_insert', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using (private.has_role(''{owner,admin,content_editor}'')) with check (private.has_role(''{owner,admin,content_editor}''))',
      t || '_update', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (private.has_role(''{owner,admin,content_editor}''))',
      t || '_delete', t);
  end loop;
end $$;

-- Site photos: content roles may list them (Supabase Storage needs SELECT to replace/remove).
create policy site_media_read on storage.objects for select to authenticated
  using (bucket_id = 'site-media' and private.has_role('{owner,admin,content_editor}'));
