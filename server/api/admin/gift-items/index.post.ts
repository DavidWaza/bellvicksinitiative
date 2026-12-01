import { giftItemSchema } from "../../../../app/features/admin/gift-items/domain/gift-item-form";
import { SHOP_MANAGERS } from "../../../../app/features/admin/products/domain/product-form";

/** POST /api/admin/gift-items — adds a "Give to a child" item. */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  let input;
  try {
    input = await giftItemSchema.validate(await readBody(event), { stripUnknown: true });
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check the form.");
  }
  const { data, error } = await staff.db
    .from("gift_items")
    .insert(giftItemRow(input))
    .select("id")
    .single();
  if (error)
    return apiFail(
      error.code === "23505"
        ? "Another item already uses that code."
        : "We couldn't add the item just now.",
    );
  await audit(event, staff, "gift_item.create", "gift_items", data.id, null, input);
  return adminOk({ id: data.id });
});
