import { SHOP_MANAGERS } from "../../../../app/features/admin/products/domain/product-form";

/** GET /api/admin/products/:id — one product for the editor (photos, options with stock). */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  const id = routeId(getRouterParam(event, "id"));
  const product = id ? await loadAdminProduct(staff.db, id) : null;
  if (!product) return apiFail("Product not found.");
  return adminOk(product);
});
