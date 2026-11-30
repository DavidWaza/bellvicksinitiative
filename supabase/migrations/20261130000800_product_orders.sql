-- =================================================================================================
-- A product (or one of its options) that has been ordered can't be deleted: orders must keep
-- pointing at what was sold. Enforced by the database itself (ON DELETE RESTRICT), not only by the
-- admin, because shop managers can't read orders and so can't see that it was sold.
-- product_order_count() tells the shop roles HOW MANY orders include a product, nothing more.
-- =================================================================================================

alter table public.order_lines drop constraint order_lines_product_id_fkey;
alter table public.order_lines
  add constraint order_lines_product_id_fkey
  foreign key (product_id) references public.products (id) on delete restrict;

alter table public.order_lines drop constraint order_lines_variant_id_fkey;
alter table public.order_lines
  add constraint order_lines_variant_id_fkey
  foreign key (variant_id) references public.product_variants (id) on delete restrict;

create or replace function public.product_order_count(p_product uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when private.has_role('{owner,admin,shop_manager}')
      then (select count(distinct order_id)::int from public.order_lines where product_id = p_product)
    else null
  end;
$$;

revoke execute on function public.product_order_count(uuid) from public, anon;
grant execute on function public.product_order_count(uuid) to authenticated, service_role;
