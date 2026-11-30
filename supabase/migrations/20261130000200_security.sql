-- =================================================================================================
-- Row Level Security. Default: NOTHING is allowed. Each policy below grants one role group one
-- kind of access. The public website never uses these (it writes with the service-role key from
-- our server); they govern staff, who reach the database through the server AS THEMSELVES.
--
-- Role groups (docs/backend-architecture.md §6.2):
--   owner, admin        everything (owner alone manages staff)
--   fulfilment          storybook + shop orders, children's photos, questionnaires
--   shop_manager        products, variants, gift items, item donations
--   finance             orders and donations (refunds stay in Paystack), payment events
--   content_editor      newsletter (content tables arrive in Phase 6)
--   programmes          forms, Back to School applications
-- =================================================================================================

-- Nobody but our server's service role touches these tables without a policy; and the anonymous
-- role (a visitor with the public anon key) gets nothing at all, even if a policy is added later.
do $$
declare t text;
begin
  foreach t in array array[
    'staff', 'audit_log', 'settings', 'products', 'product_images', 'product_variants',
    'gift_items', 'orders', 'order_lines', 'order_files', 'order_events', 'payment_events',
    'storybook_requests', 'donations', 'form_submissions', 'sponsorship_applications',
    'sponsorship_files', 'item_donations', 'item_donation_files', 'newsletter_subscribers',
    'email_outbox'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

-- Shorthands --------------------------------------------------------------------------------------
-- (Written out in each policy: Postgres policies can't share a variable.)

-- Staff -------------------------------------------------------------------------------------------
create policy staff_read on public.staff for select to authenticated
  using (user_id = auth.uid() or public.has_role('{owner,admin}'));
create policy staff_insert on public.staff for insert to authenticated
  with check (public.has_role('{owner}'));
create policy staff_update on public.staff for update to authenticated
  using (public.has_role('{owner}')) with check (public.has_role('{owner}'));
-- No delete policy: staff are deactivated, never deleted (the audit trail keeps their id).

-- Audit log: insert your own entries; owners/admins read; nobody updates or deletes -------------
create policy audit_insert on public.audit_log for insert to authenticated
  with check (public.is_staff() and actor_id = auth.uid());
create policy audit_read on public.audit_log for select to authenticated
  using (public.has_role('{owner,admin}'));

-- Settings ----------------------------------------------------------------------------------------
create policy settings_read on public.settings for select to authenticated
  using (public.is_staff());
create policy settings_write on public.settings for insert to authenticated
  with check (public.has_role('{owner,admin}'));
create policy settings_update on public.settings for update to authenticated
  using (public.has_role('{owner,admin}')) with check (public.has_role('{owner,admin}'));

-- Shop catalogue: every staff member may read; shop managers edit ------------------------------
do $$
declare t text;
begin
  foreach t in array array['products', 'product_images', 'product_variants', 'gift_items'] loop
    execute format(
      'create policy %I on public.%I for select to authenticated using (public.is_staff())',
      t || '_read', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (public.has_role(''{owner,admin,shop_manager}''))',
      t || '_insert', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using (public.has_role(''{owner,admin,shop_manager}'')) with check (public.has_role(''{owner,admin,shop_manager}''))',
      t || '_update', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (public.has_role(''{owner,admin,shop_manager}''))',
      t || '_delete', t);
  end loop;
end $$;

-- Orders ------------------------------------------------------------------------------------------
create policy orders_read on public.orders for select to authenticated
  using (public.has_role('{owner,admin,fulfilment,finance}'));
create policy orders_update on public.orders for update to authenticated
  using (public.has_role('{owner,admin,fulfilment,finance}'))
  with check (public.has_role('{owner,admin,fulfilment,finance}'));
create policy order_lines_read on public.order_lines for select to authenticated
  using (public.has_role('{owner,admin,fulfilment,finance}'));
create policy order_events_read on public.order_events for select to authenticated
  using (public.has_role('{owner,admin,fulfilment,finance}'));
create policy order_events_insert on public.order_events for insert to authenticated
  with check (public.has_role('{owner,admin,fulfilment,finance}') and actor_id = auth.uid());
-- Children's photos and covers: only the people who make the books.
create policy order_files_read on public.order_files for select to authenticated
  using (public.has_role('{owner,admin,fulfilment}'));
create policy payment_events_read on public.payment_events for select to authenticated
  using (public.has_role('{owner,admin,finance}'));

-- Storybook questionnaires (children's details) --------------------------------------------------
create policy storybook_requests_read on public.storybook_requests for select to authenticated
  using (public.has_role('{owner,admin,fulfilment}'));
create policy storybook_requests_update on public.storybook_requests for update to authenticated
  using (public.has_role('{owner,admin,fulfilment}'))
  with check (public.has_role('{owner,admin,fulfilment}'));

-- Donations ---------------------------------------------------------------------------------------
create policy donations_read on public.donations for select to authenticated
  using (public.has_role('{owner,admin,finance}'));
create policy donations_update on public.donations for update to authenticated
  using (public.has_role('{owner,admin,finance}'))
  with check (public.has_role('{owner,admin,finance}'));

-- Forms and Back to School ------------------------------------------------------------------------
create policy forms_read on public.form_submissions for select to authenticated
  using (public.has_role('{owner,admin,programmes}'));
create policy forms_update on public.form_submissions for update to authenticated
  using (public.has_role('{owner,admin,programmes}'))
  with check (public.has_role('{owner,admin,programmes}'));
create policy sponsorship_read on public.sponsorship_applications for select to authenticated
  using (public.has_role('{owner,admin,programmes}'));
create policy sponsorship_update on public.sponsorship_applications for update to authenticated
  using (public.has_role('{owner,admin,programmes}'))
  with check (public.has_role('{owner,admin,programmes}'));
create policy sponsorship_files_read on public.sponsorship_files for select to authenticated
  using (public.has_role('{owner,admin,programmes}'));

-- Item donations ----------------------------------------------------------------------------------
create policy item_donations_read on public.item_donations for select to authenticated
  using (public.has_role('{owner,admin,shop_manager}'));
create policy item_donations_update on public.item_donations for update to authenticated
  using (public.has_role('{owner,admin,shop_manager}'))
  with check (public.has_role('{owner,admin,shop_manager}'));
create policy item_donation_files_read on public.item_donation_files for select to authenticated
  using (public.has_role('{owner,admin,shop_manager}'));

-- Newsletter --------------------------------------------------------------------------------------
create policy newsletter_read on public.newsletter_subscribers for select to authenticated
  using (public.has_role('{owner,admin,content_editor}'));
create policy newsletter_update on public.newsletter_subscribers for update to authenticated
  using (public.has_role('{owner,admin}')) with check (public.has_role('{owner,admin}'));

-- Email log ---------------------------------------------------------------------------------------
create policy email_outbox_read on public.email_outbox for select to authenticated
  using (public.has_role('{owner,admin}'));

-- -------------------------------------------------------------------------------------------------
-- First owner. Run ONCE after inviting the owner in Supabase Auth (see supabase/README.md):
--   select public.bootstrap_owner('info@bellvicksinitiative.org', 'Bellvicks Admin');
-- Refuses if any staff already exist, and only the service role / SQL editor may call it.
-- -------------------------------------------------------------------------------------------------
create or replace function public.bootstrap_owner(p_email text, p_name text default '')
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid;
begin
  if exists (select 1 from public.staff) then
    raise exception 'Staff already exist: invite further people from the admin dashboard';
  end if;
  select id into uid from auth.users where lower(email) = lower(p_email);
  if uid is null then
    raise exception 'No Supabase Auth user with email %: invite them first', p_email;
  end if;
  insert into public.staff (user_id, email, full_name, role) values (uid, lower(p_email), p_name, 'owner');
  return 'Owner created: ' || p_email;
end;
$$;
revoke execute on function public.bootstrap_owner(text, text) from public, anon, authenticated;

-- The helpers are safe to call (they only answer "may I?"), but nobody anonymous needs them.
revoke execute on function public.has_role(public.staff_role[]) from public, anon;
revoke execute on function public.is_staff() from public, anon;
grant execute on function public.has_role(public.staff_role[]) to authenticated;
grant execute on function public.is_staff() to authenticated;
