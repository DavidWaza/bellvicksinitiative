import { SHOP_MANAGERS } from "../../../../app/features/admin/products/domain/product-form";

/**
 * DELETE /api/admin/products/:id — removes a product that was never sold, with its photos.
 * A product that's in any order is ARCHIVED instead (orders keep pointing at it).
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  const id = routeId(getRouterParam(event, "id"));
  const before = id ? await loadAdminProduct(staff.db, id) : null;
  if (!before) return apiFail("Product not found.");
  if (before.orderCount > 0)
    return apiFail("This item has been ordered, so it can't be deleted. Archive it instead.");
  if (before.variants.some((v) => v.reserved > 0))
    return apiFail("Someone is checking out with this item right now. Try again later.");

  const { data: images } = await staff.db
    .from("product_images")
    .select("storage_path")
    .eq("product_id", id);
  const { error } = await staff.db.from("products").delete().eq("id", id);
  // The database refuses to delete anything that has been ordered (even if we couldn't see it).
  if (error)
    return apiFail(
      error.code === "23503"
        ? "This item has been ordered, so it can't be deleted. Archive it instead."
        : "We couldn't delete the product just now.",
    );
  if (images?.length)
    await staff.db.storage.from(PRODUCT_PHOTO_BUCKET).remove(images.map((i) => i.storage_path));
  // An offer it came from goes back to "collected", ready to be listed again.
  if (before.itemOffer)
    await staff.db
      .from("item_donations")
      .update({ status: "collected" })
      .eq("id", before.itemOffer.id)
      .eq("status", "listed");
  await audit(
    event,
    staff,
    "product.delete",
    "products",
    id,
    { name: before.name, slug: before.slug },
    null,
  );
  return adminOk({ id });
});
