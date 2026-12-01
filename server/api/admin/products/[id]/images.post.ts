import {
  MAX_PHOTO_BYTES,
  MAX_PRODUCT_PHOTOS,
  SHOP_MANAGERS,
} from "../../../../../app/features/admin/products/domain/product-form";

/**
 * POST /api/admin/products/:id/images (multipart: photo, alt) — adds one photo. The editor shrinks
 * photos in the browser first (~1600px JPEG). The type is read from the file's bytes, never its
 * name; JPEG, PNG and WebP only.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  const id = routeId(getRouterParam(event, "id"));
  if (!id) return apiFail("Product not found.");
  const { count } = await staff.db
    .from("product_images")
    .select("id", { count: "exact", head: true })
    .eq("product_id", id);
  if ((count ?? 0) >= MAX_PRODUCT_PHOTOS)
    return apiFail(`A product can have up to ${MAX_PRODUCT_PHOTOS} photos.`);
  const { data: product } = await staff.db
    .from("products")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();
  if (!product) return apiFail("Product not found.");

  const parts = (await readMultipartFormData(event).catch(() => null)) ?? [];
  const photo = parts.find((p) => p.name === "photo" && p.filename);
  const alt =
    parts
      .find((p) => p.name === "alt")
      ?.data.toString("utf8")
      .replace(/[\p{Cc}]/gu, " ")
      .trim() ?? "";
  if (!photo) return apiFail("Choose a photo to upload.");
  if (photo.data.length > MAX_PHOTO_BYTES)
    return apiFail("That photo is too large. Please use one under 4 MB.");
  const type = sniffImage(photo.data);
  if (!type) return apiFail("Please upload a JPEG, PNG or WebP photo.");

  const result = await addProductPhoto(staff.db, id, photo.data, type, alt || product.name);
  if ("error" in result) return apiFail(result.error);
  await audit(event, staff, "product.photo.add", "products", id, null, { image: result.id });
  return adminOk(await loadAdminProduct(staff.db, id));
});
