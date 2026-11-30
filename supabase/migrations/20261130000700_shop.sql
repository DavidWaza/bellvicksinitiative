-- =================================================================================================
-- Phase 3: The Giving Shop in the database (docs/backend-architecture.md §12).
--   1. reserve_order_stock: checkout reserves EVERY line of an order at once, or none of them.
--   2. commit_order_stock: safe when an order abandoned earlier (stock already released) is paid
--      after all. It no longer takes units out of other buyers' reservations, and it records
--      'stock_short' when the item sold out in between, so staff see it on the order.
--   3. abandon_stale_orders: unpaid checkouts older than N hours → 'abandoned', stock released
--      (run hourly by /api/cron/abandoned-checkouts).
--   4. Staff can list/remove product photos (Supabase Storage needs SELECT to delete).
-- =================================================================================================

/** Reserves every variant line of an unpaid order. All or nothing: returns false and changes nothing. */
create or replace function public.reserve_order_stock(p_order uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  l record;
begin
  for l in
    select variant_id, sum(quantity)::int as qty
      from public.order_lines
     where order_id = p_order and variant_id is not null
     group by variant_id
     order by variant_id -- a fixed order, so two checkouts never wait on each other in a loop
  loop
    update public.product_variants
       set reserved = reserved + case when stock is null then 0 else l.qty end
     where id = l.variant_id
       and (stock is null or stock - reserved >= l.qty);
    if not found then
      raise exception 'out_of_stock' using errcode = 'P0001';
    end if;
  end loop;
  insert into public.order_events (order_id, type) values (p_order, 'stock_reserved');
  return true;
exception
  when sqlstate 'P0001' then
    return false; -- the block's changes are rolled back
end;
$$;

create or replace function public.commit_order_stock(p_order uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  was_released boolean;
  short boolean;
begin
  if exists (select 1 from public.order_events where order_id = p_order and type = 'stock_committed') then
    return;
  end if;
  was_released := exists (
    select 1 from public.order_events where order_id = p_order and type = 'stock_released');

  with l as (
    select variant_id, sum(quantity)::int as qty
      from public.order_lines
     where order_id = p_order and variant_id is not null
     group by variant_id
  )
  select coalesce(bool_or(
           case when was_released then v.stock - v.reserved < l.qty else v.stock < l.qty end), false)
    into short
    from public.product_variants v join l on l.variant_id = v.id
   where v.stock is not null;

  update public.product_variants v
     set stock = greatest(0, v.stock - l.qty),
         reserved = case
           when was_released then least(v.reserved, greatest(0, v.stock - l.qty))
           else least(greatest(0, v.reserved - l.qty), greatest(0, v.stock - l.qty))
         end
    from (select variant_id, sum(quantity)::int as qty
            from public.order_lines
           where order_id = p_order and variant_id is not null
           group by variant_id) l
   where v.id = l.variant_id and v.stock is not null;

  insert into public.order_events (order_id, type) values (p_order, 'stock_committed');
  if short then
    insert into public.order_events (order_id, type, note)
    values (p_order, 'stock_short', 'Paid after the checkout expired, and part of it had sold out meanwhile. Check stock before dispatch.');
  end if;
end;
$$;

/** Unpaid checkouts older than p_hours: mark abandoned and give their stock back. Returns how many. */
create or replace function public.abandon_stale_orders(p_hours integer default 24)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  o record;
  n integer := 0;
begin
  for o in
    update public.orders
       set status = 'abandoned'
     where status = 'pending'
       and created_at < now() - make_interval(hours => greatest(p_hours, 1))
    returning id
  loop
    perform public.release_order_stock(o.id);
    insert into public.order_events (order_id, type, note)
    values (o.id, 'abandoned', 'Not paid within ' || greatest(p_hours, 1) || ' hours');
    n := n + 1;
  end loop;
  return n;
end;
$$;

revoke execute on function public.reserve_order_stock(uuid) from public, anon, authenticated;
revoke execute on function public.commit_order_stock(uuid) from public, anon, authenticated;
revoke execute on function public.abandon_stale_orders(integer) from public, anon, authenticated;
grant execute on function public.reserve_order_stock(uuid) to service_role;
grant execute on function public.commit_order_stock(uuid) to service_role;
grant execute on function public.abandon_stale_orders(integer) to service_role;

-- Product photos: staff who manage the shop may list them (needed to replace/remove a file).
create policy product_images_read on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and private.has_role('{owner,admin,shop_manager}'));
