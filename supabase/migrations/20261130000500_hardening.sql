-- =================================================================================================
-- Hardening after Supabase's advisors (2026-11-30):
--   1. The permission helpers move to a PRIVATE schema the API doesn't expose, so they can't be
--      called as /rest/v1/rpc/... (they only answered "am I allowed?", but nothing should be
--      callable that doesn't need to be). Policies keep working: they reference functions by id.
--   2. auth.uid() in policies is wrapped in (select …) so Postgres evaluates it once per query,
--      not once per row.
--   3. Every foreign key gets an index (joins and cascades stay fast as tables grow).
-- =================================================================================================

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

alter function public.has_role(public.staff_role[]) set schema private;
alter function public.is_staff() set schema private;

-- is_staff's body names has_role by schema, so it's recreated to point at the new home.
create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role(enum_range(null::public.staff_role));
$$;

revoke execute on function private.has_role(public.staff_role[]) from public, anon;
revoke execute on function private.is_staff() from public, anon;
grant execute on function private.has_role(public.staff_role[]) to authenticated, service_role;
grant execute on function private.is_staff() to authenticated, service_role;

-- 2. One evaluation per query ---------------------------------------------------------------------
drop policy staff_read on public.staff;
create policy staff_read on public.staff for select to authenticated
  using (user_id = (select auth.uid()) or private.has_role('{owner,admin}'));

drop policy audit_insert on public.audit_log;
create policy audit_insert on public.audit_log for insert to authenticated
  with check (private.is_staff() and actor_id = (select auth.uid()));

drop policy order_events_insert on public.order_events;
create policy order_events_insert on public.order_events for insert to authenticated
  with check (private.has_role('{owner,admin,fulfilment,finance}') and actor_id = (select auth.uid()));

-- 3. Indexes for foreign keys -------------------------------------------------------------------
create index if not exists audit_log_actor_idx on public.audit_log (actor_id);
create index if not exists form_submissions_assigned_idx on public.form_submissions (assigned_to);
create index if not exists item_donations_assigned_idx on public.item_donations (assigned_to);
create index if not exists item_donations_product_idx on public.item_donations (product_id);
create index if not exists order_events_actor_idx on public.order_events (actor_id);
create index if not exists order_files_line_idx on public.order_files (line_id);
create index if not exists order_lines_gift_idx on public.order_lines (gift_item_id);
create index if not exists order_lines_product_idx on public.order_lines (product_id);
create index if not exists order_lines_variant_idx on public.order_lines (variant_id);
create index if not exists products_item_donation_idx on public.products (item_donation_id);
create index if not exists settings_updated_by_idx on public.settings (updated_by);
create index if not exists sponsorship_assigned_idx on public.sponsorship_applications (assigned_to);
create index if not exists storybook_requests_order_idx on public.storybook_requests (order_id);
