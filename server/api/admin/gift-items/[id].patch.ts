import { giftItemSchema } from "../../../../app/features/admin/gift-items/domain/gift-item-form";
import { SHOP_MANAGERS } from "../../../../app/features/admin/products/domain/product-form";

/** PATCH /api/admin/gift-items/:id — the whole item (price, wording, on/off, order). */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  const id = routeId(getRouterParam(event, "id"));
  const { data: before } = id
    ? await staff.db.from("gift_items").select("*").eq("id", id).maybeSingle()
    : { data: null };
  if (!before) return apiFail("Item not found.");
  let input;
  try {
    input = await giftItemSchema.validate(await readBody(event), { stripUnknown: true });
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check the form.");
  }
  const { error } = await staff.db.from("gift_items").update(giftItemRow(input)).eq("id", id);
  if (error)
    return apiFail(
      error.code === "23505"
        ? "Another item already uses that code."
        : "We couldn't save the item just now.",
    );
  await audit(event, staff, "gift_item.update", "gift_items", id, before, input);
  return adminOk({ id });
});
