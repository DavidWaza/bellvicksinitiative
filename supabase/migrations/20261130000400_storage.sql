-- =================================================================================================
-- Storage buckets (docs/backend-architecture.md §5).
--   product-images   PUBLIC read. Shop photos. Shop managers write.
--   site-media       PUBLIC read. Site photos (consent is enforced by the app before publishing).
--   private-uploads  PRIVATE. Children's photos, covers, receipts, passports, documents.
--                    Read only through short-lived signed links made by our server for staff.
-- Visitors never write directly: our server hands out one-time signed upload URLs (service role).
-- Folder (first path segment) of private-uploads says what a file belongs to:
--   orders/…  storybook/…  item-donations/…  sponsorship/…
-- =================================================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880,
     array['image/jpeg', 'image/png', 'image/webp']),
  ('site-media', 'site-media', true, 5242880,
     array['image/jpeg', 'image/png', 'image/webp']),
  ('private-uploads', 'private-uploads', false, 10485760,
     array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- Public buckets: staff with the right role may add/replace/remove files -----------------------
create policy product_images_write on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.has_role('{owner,admin,shop_manager}'));
create policy product_images_update on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.has_role('{owner,admin,shop_manager}'));
create policy product_images_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.has_role('{owner,admin,shop_manager}'));

create policy site_media_write on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and public.has_role('{owner,admin,content_editor}'));
create policy site_media_update on storage.objects for update to authenticated
  using (bucket_id = 'site-media' and public.has_role('{owner,admin,content_editor}'));
create policy site_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'site-media' and public.has_role('{owner,admin,content_editor}'));

-- Private uploads: read by folder, matching the table policies ----------------------------------
create policy private_orders_read on storage.objects for select to authenticated
  using (bucket_id = 'private-uploads'
         and (storage.foldername(name))[1] in ('orders', 'storybook')
         and public.has_role('{owner,admin,fulfilment}'));
create policy private_item_donations_read on storage.objects for select to authenticated
  using (bucket_id = 'private-uploads'
         and (storage.foldername(name))[1] = 'item-donations'
         and public.has_role('{owner,admin,shop_manager}'));
create policy private_sponsorship_read on storage.objects for select to authenticated
  using (bucket_id = 'private-uploads'
         and (storage.foldername(name))[1] = 'sponsorship'
         and public.has_role('{owner,admin,programmes}'));
-- No staff insert/update/delete on private-uploads: files arrive from visitors via signed upload
-- URLs, and the retention job (service role) deletes them.
