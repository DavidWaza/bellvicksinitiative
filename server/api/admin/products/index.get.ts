import {
  PUBLISH_STATUS_LABELS,
  SHOP_MANAGERS,
  type PublishStatus,
} from "../../../../app/features/admin/products/domain/product-form";
import type { AdminProductSummary } from "../../../../app/features/admin/products/domain/product-types";

/** GET /api/admin/products?status=&q=&page=&pageSize= — shop order first, then newest. */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  const q = getQuery(event);
  const status = String(q.status ?? "");
  const search = String(q.q ?? "")
    .replace(/[^\p{L}\p{N} -]/gu, "")
    .trim()
    .slice(0, 60);

  const {
    rows: data,
    info,
    error,
  } = await runPaged((from, to) => {
    let query = staff.db
      .from("products")
      .select(
        "id, slug, name, status, category, price_kobo, updated_at, product_images(storage_path, sort), product_variants(stock, reserved)",
        { count: "exact" },
      )
      .order("sort")
      .order("created_at", { ascending: false })
      .range(from, to);
    if (status in PUBLISH_STATUS_LABELS) query = query.eq("status", status as PublishStatus);
    if (search) query = query.or(`name.ilike.%${search}%,slug.ilike.%${search}%`);
    return query;
  }, readPaging(event));
  if (error && error.code !== "PGRST103") return apiFail("We couldn't load the products just now.");
  const products: AdminProductSummary[] = data.map((p) => {
    const first = [...p.product_images].sort((a, b) => a.sort - b.sort)[0];
    const unlimited = p.product_variants.some((v) => v.stock === null);
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      status: p.status,
      category: p.category,
      priceNgn: p.price_kobo / 100,
      photo: first ? productPhotoUrl(first.storage_path) : null,
      stock: unlimited ? null : p.product_variants.reduce((n, v) => n + (v.stock ?? 0), 0),
      reserved: p.product_variants.reduce((n, v) => n + v.reserved, 0),
      updatedAt: p.updated_at,
    };
  });
  return adminOk({ products, ...info });
});
