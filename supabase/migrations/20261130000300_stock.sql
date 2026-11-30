-- =================================================================================================
-- Stock for The Giving Shop. Checkout RESERVES stock in the same transaction that creates the
-- pending order, so two buyers can never both take the last item. Payment COMMITS the reservation
-- (stock goes down); an abandoned or cancelled order RELEASES it. Only our server (service role)
-- may call these.
-- =================================================================================================

/**
 * Reserves `p_qty` of a variant. Returns false (and changes nothing) when there isn't enough.
 * `stock` null means unlimited: always succeeds and reserves nothing.
 */
create or replace function public.reserve_variant(p_variant uuid, p_qty integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare ok boolean;
begin
  if p_qty < 1 then
    return false;
  end if;
  update public.product_variants
     set reserved = reserved + case when stock is null then 0 else p_qty end
   where id = p_variant
     and (stock is null or stock - reserved >= p_qty)
  returning true into ok;
  return coalesce(ok, false);
end;
$$;

/** Payment confirmed: the reserved units are sold. Idempotent per order (an event row marks it). */
create or replace function public.commit_order_stock(p_order uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.order_events where order_id = p_order and type = 'stock_committed') then
    return;
  end if;
  update public.product_variants v
     set stock = v.stock - l.qty, reserved = greatest(0, v.reserved - l.qty)
    from (select variant_id, sum(quantity)::int as qty
            from public.order_lines
           where order_id = p_order and variant_id is not null
           group by variant_id) l
   where v.id = l.variant_id and v.stock is not null;
  insert into public.order_events (order_id, type) values (p_order, 'stock_committed');
end;
$$;

/** Unpaid order abandoned or cancelled: give the reserved units back. Idempotent per order. */
create or replace function public.release_order_stock(p_order uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.order_events
              where order_id = p_order and type in ('stock_released', 'stock_committed')) then
    return;
  end if;
  update public.product_variants v
     set reserved = greatest(0, v.reserved - l.qty)
    from (select variant_id, sum(quantity)::int as qty
            from public.order_lines
           where order_id = p_order and variant_id is not null
           group by variant_id) l
   where v.id = l.variant_id and v.stock is not null;
  insert into public.order_events (order_id, type) values (p_order, 'stock_released');
end;
$$;

revoke execute on function public.reserve_variant(uuid, integer) from public, anon, authenticated;
revoke execute on function public.commit_order_stock(uuid) from public, anon, authenticated;
revoke execute on function public.release_order_stock(uuid) from public, anon, authenticated;
grant execute on function public.reserve_variant(uuid, integer) to service_role;
grant execute on function public.commit_order_stock(uuid) to service_role;
grant execute on function public.release_order_stock(uuid) to service_role;
