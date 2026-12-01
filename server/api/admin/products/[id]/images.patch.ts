import { SHOP_MANAGERS } from "../../../../../app/features/admin/products/domain/product-form";

/**
 * PATCH /api/admin/products/:id/images {order: imageId[], alts?: {imageId: text}} — photo order
 * (the first is the main photo) and descriptions for screen readers.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  const id = routeId(getRouterParam(event, "id"));
  const before = id ? await loadAdminProduct(staff.db, id) : null;
  if (!before) return apiFail("Product not found.");
  const body = await readBody<{ order?: unknown; alts?: Record<string, unknown> }>(event).catch(
    () => null,
  );
  const order = Array.isArray(body?.order)
    ? body!.order.map(String)
    : before.images.map((i) => i.id);
  const known = new Set(before.images.map((i) => i.id));
  if (order.length !== known.size || order.some((x) => !known.has(x)))
    return apiFail("The photos changed elsewhere. Please reload the page.");

  for (const [sort, imageId] of order.entries()) {
    const alt = body?.alts?.[imageId];
    const { error } = await staff.db
      .from("product_images")
      .update({
        sort,
        ...(typeof alt === "string"
          ? {
              alt: alt
                .replace(/[\p{Cc}]/gu, " ")
                .trim()
                .slice(0, 200),
            }
          : {}),
      })
      .eq("id", imageId)
      .eq("product_id", id);
    if (error) return apiFail("We couldn't save the photos just now.");
  }
  await audit(
    event,
    staff,
    "product.photo.order",
    "products",
    id,
    { order: before.images.map((i) => i.id) },
    { order },
  );
  return adminOk(await loadAdminProduct(staff.db, id));
});
