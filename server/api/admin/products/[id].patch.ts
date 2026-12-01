import {
  detailsToList,
  productSchema,
  PUBLISH_STATUS_LABELS,
  publishProblem,
  SHOP_MANAGERS,
  type PublishStatus,
} from "../../../../app/features/admin/products/domain/product-form";

/**
 * PATCH /api/admin/products/:id {product?, status?}
 *   product  the whole form (fields + options); validated with the same schema as the editor.
 *   status   draft | published | archived. Publishing needs a price, a photo and an option.
 * The shop's pages pick changes up within about a minute (cached catalogue + ISR).
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  const id = routeId(getRouterParam(event, "id"));
  const before = id ? await loadAdminProduct(staff.db, id) : null;
  if (!before) return apiFail("Product not found.");
  const body = await readBody<{ product?: unknown; status?: string }>(event).catch(() => null);
  if (!body || (body.product === undefined && body.status === undefined))
    return apiFail("Nothing to change.");

  if (body.product !== undefined) {
    let input;
    try {
      input = await productSchema.validate(body.product, { stripUnknown: true });
    } catch (e) {
      return apiFail(e instanceof Error ? e.message : "Please check the form.");
    }
    // A product in the shop must stay sellable.
    if (before.status === "published") {
      const problem = publishProblem({
        priceNgn: input.priceNgn,
        photos: before.images.length,
        variants: input.variants.length,
      });
      if (problem)
        return apiFail(problem.replace("before putting it in the shop", "while it's in the shop"));
    }
    const { error } = await staff.db
      .from("products")
      .update({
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
      })
      .eq("id", id);
    if (error)
      return apiFail(
        error.code === "23505"
          ? "Another product already uses that web address. Please change it."
          : "We couldn't save the product just now.",
      );
    const problem = await syncVariants(staff.db, id, input.variants);
    await audit(
      event,
      staff,
      "product.update",
      "products",
      id,
      { name: before.name, priceNgn: before.priceNgn, variants: before.variants },
      { name: input.name, priceNgn: input.priceNgn, variants: input.variants },
    );
    if (problem) return apiFail(`Details saved, but: ${problem}`);
  }

  if (body.status !== undefined && body.status !== before.status) {
    if (!(String(body.status) in PUBLISH_STATUS_LABELS)) return apiFail("Choose a valid status.");
    const status = body.status as PublishStatus;
    if (status === "published") {
      const now = await loadAdminProduct(staff.db, id);
      const problem = publishProblem({
        priceNgn: now?.priceNgn ?? 0,
        photos: now?.images.length ?? 0,
        variants: now?.variants.length ?? 0,
      });
      if (problem) return apiFail(problem);
    }
    const { error } = await staff.db
      .from("products")
      .update({
        status,
        ...(status === "published" ? { published_at: new Date().toISOString() } : {}),
      })
      .eq("id", id);
    if (error) return apiFail("We couldn't change the status just now.");
    await audit(
      event,
      staff,
      "product.status",
      "products",
      id,
      { status: before.status },
      { status },
    );
  }
  return adminOk(await loadAdminProduct(staff.db, id));
});
