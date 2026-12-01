-- =================================================================================================
-- Phase 7: "delete a person's data" (a privacy request), as ONE transaction.
--   Paid orders and gifts are financial records: they're KEPT, but the person's name, email, phone,
--   address, notes and the children's details on the order are removed ("(erased)").
--   Everything else about them is DELETED: form messages, storybook questionnaires, item offers,
--   Back to School applications, the newsletter subscription, the logged emails, and webhook
--   payloads that mention them are redacted.
-- Only owners and admins may run it (checked inside). It returns the private files to remove from
-- Storage; our server removes them and writes the activity log entry (with counts, not the email).
-- =================================================================================================

create or replace function public.erase_person(p_email text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e text := lower(trim(coalesce(p_email, '')));
  redacted text;
  paths text[] := '{}';
  n_orders int := 0;
  n_donations int := 0;
  n_forms int := 0;
  n_requests int := 0;
  n_offers int := 0;
  n_applications int := 0;
  n_newsletter int := 0;
  n_emails int := 0;
  n_events int := 0;
begin
  if not private.has_role('{owner,admin}') then
    raise exception 'Only an owner or admin can delete a person''s data' using errcode = '42501';
  end if;
  if e !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Enter a valid email address' using errcode = '22023';
  end if;
  redacted := 'erased-' || substr(md5(e), 1, 12) || '@redacted.invalid';

  -- Files to remove (returned to the server, which deletes them from Storage).
  paths := paths || coalesce((
    select array_agg(f.storage_path) from public.order_files f
      join public.orders o on o.id = f.order_id
     where lower(o.customer_email) = e and f.deleted_at is null), '{}');
  update public.order_files f set deleted_at = now()
    from public.orders o
   where o.id = f.order_id and lower(o.customer_email) = e and f.deleted_at is null;
  paths := paths || coalesce((
    select array_agg(photo_path) from public.storybook_requests
     where lower(parent_email) = e and photo_path is not null), '{}');
  paths := paths || coalesce((
    select array_agg(f.storage_path) from public.item_donation_files f
      join public.item_donations d on d.id = f.item_donation_id
     where lower(d.email) = e or lower(d.payload ->> 'email') = e), '{}');
  paths := paths || coalesce((
    select array_agg(f.storage_path) from public.sponsorship_files f
      join public.sponsorship_applications a on a.id = f.application_id
     where e in (lower(a.payload ->> 'email'), lower(a.payload ->> 'parentEmail'), lower(a.payload ->> 'schoolEmail'))), '{}');

  -- Financial records: kept, personal details removed.
  update public.order_lines l set child = null
    from public.orders o
   where o.id = l.order_id and lower(o.customer_email) = e and l.child is not null;
  update public.orders
     set customer_name = '(erased)', customer_email = redacted, customer_phone = '',
         delivery = '{}'::jsonb, notes = ''
   where lower(customer_email) = e;
  get diagnostics n_orders = row_count;
  update public.donations
     set donor_name = '(erased)', donor_email = redacted, message = ''
   where lower(donor_email) = e;
  get diagnostics n_donations = row_count;

  -- Everything else: deleted (files rows go with their parent).
  delete from public.form_submissions where lower(email) = e or lower(payload ->> 'email') = e;
  get diagnostics n_forms = row_count;
  delete from public.storybook_requests where lower(parent_email) = e;
  get diagnostics n_requests = row_count;
  delete from public.item_donations where lower(email) = e or lower(payload ->> 'email') = e;
  get diagnostics n_offers = row_count;
  delete from public.sponsorship_applications
   where e in (lower(payload ->> 'email'), lower(payload ->> 'parentEmail'), lower(payload ->> 'schoolEmail'));
  get diagnostics n_applications = row_count;
  delete from public.newsletter_subscribers where lower(email) = e;
  get diagnostics n_newsletter = row_count;
  delete from public.email_outbox where lower(to_email) = e or lower(payload ->> 'reply_to') = e;
  get diagnostics n_emails = row_count;
  update public.payment_events set payload = jsonb_build_object('redacted', true)
   where position(e in lower(payload::text)) > 0;
  get diagnostics n_events = row_count;

  return jsonb_build_object(
    'orders', n_orders, 'donations', n_donations, 'forms', n_forms,
    'questionnaires', n_requests, 'itemOffers', n_offers, 'applications', n_applications,
    'newsletter', n_newsletter, 'emails', n_emails, 'paymentEvents', n_events,
    'paths', to_jsonb(paths));
end;
$$;

revoke execute on function public.erase_person(text) from public, anon;
grant execute on function public.erase_person(text) to authenticated, service_role;
