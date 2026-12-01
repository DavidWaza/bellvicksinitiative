import {
  detailsToList,
  productSchema,
  SHOP_MANAGERS,
} from "../../../../app/features/admin/products/domain/product-form";

/** POST /api/admin/products — creates a product as a DRAFT (photos are added next, then publish). */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  let input;
  try {
    input = await productSchema.validate(await readBody(event), { stripUnknown: true });
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check the form.");
  }
  const { data, error } = await staff.db
    .from("products")
    .insert({
      slug: input.slug,
      name: input.name,
      category: input.category,
      price_kobo: Math.round(input.priceNgn * 100),
      summary: input.summary,
      description: input.description,
      details: detailsToList(input.details),
      badge: input.badge || null,
      donor_name: input.donorName || null,
      show_donor: input.showDonor,
      sort: input.sort,
      status: "draft",
    })
    .select("id")
    .single();
  if (error)
    return apiFail(
      error.code === "23505"
        ? "Another product already uses that web address. Please change it."
        : "We couldn't create the product just now.",
    );
  const problem = await syncVariants(
    staff.db,
    data.id,
    input.variants.map(({ id: _id, ...v }) => v),
  );
  await audit(event, staff, "product.create", "products", data.id, null, {
    name: input.name,
    slug: input.slug,
  });
  return adminOk({ id: data.id, warning: problem });
});
