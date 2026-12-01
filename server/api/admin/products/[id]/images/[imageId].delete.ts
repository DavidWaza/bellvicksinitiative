import {
  publishProblem,
  SHOP_MANAGERS,
} from "../../../../../../app/features/admin/products/domain/product-form";

/** DELETE /api/admin/products/:id/images/:imageId — removes a photo (file and record). */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  const id = routeId(getRouterParam(event, "id"));
  const imageId = routeId(getRouterParam(event, "imageId"));
  const before = id ? await loadAdminProduct(staff.db, id) : null;
  if (!before || !imageId) return apiFail("Photo not found.");
  if (before.status === "published" && before.images.length <= 1)
    return apiFail(
      publishProblem({
        priceNgn: before.priceNgn,
        photos: 0,
        variants: before.variants.length,
      }).replace(
        "before putting it in the shop",
        "while it's in the shop. Add another photo first, or take it out of the shop",
      ),
    );
  const { data: image } = await staff.db
    .from("product_images")
    .select("storage_path")
    .eq("id", imageId)
    .eq("product_id", id)
    .maybeSingle();
  if (!image) return apiFail("Photo not found.");
  const { error } = await staff.db.from("product_images").delete().eq("id", imageId);
  if (error) return apiFail("We couldn't remove the photo just now.");
  await staff.db.storage.from(PRODUCT_PHOTO_BUCKET).remove([image.storage_path]);
  await audit(event, staff, "product.photo.remove", "products", id, { image: imageId }, null);
  return adminOk(await loadAdminProduct(staff.db, id));
});
