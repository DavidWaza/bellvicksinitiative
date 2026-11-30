import type { AdminGiftItem } from "../../../../app/features/admin/gift-items/domain/gift-item-form";
import { SHOP_MANAGERS } from "../../../../app/features/admin/products/domain/product-form";

/** GET /api/admin/gift-items — every "Give to a child" item, on and off, in shop order. */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  const { data, error } = await staff.db
    .from("gift_items")
    .select("id, slug, name, quantity_text, price_kobo, blurb, icon, tone, active, sort")
    .order("sort")
    .order("name");
  if (error) return apiFail("We couldn't load the items just now.");
  const items: AdminGiftItem[] = data.map((g) => ({
    id: g.id,
    slug: g.slug,
    name: g.name,
    quantityText: g.quantity_text,
    priceNgn: g.price_kobo / 100,
    blurb: g.blurb,
    icon: g.icon,
    tone: g.tone,
    active: g.active,
    sort: g.sort,
  }));
  return adminOk({ items });
});
