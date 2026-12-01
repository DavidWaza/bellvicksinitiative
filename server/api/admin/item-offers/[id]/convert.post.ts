import { canConvert } from "../../../../../app/features/admin/item-offers/domain/offer-status";
import {
  SHOP_MANAGERS,
  slugify,
  type ProductCategory,
} from "../../../../../app/features/admin/products/domain/product-form";

/**
 * POST /api/admin/item-offers/:id/convert — turns an accepted offer into a DRAFT product:
 * name, category, description and quantity from the donor's answers; the donor's photos are
 * COPIED from the private uploads into the shop's photos. The price starts at ₦0 (a draft can't
 * be published without a price), and the donor is NOT named on the site unless staff tick
 * "show the donor" with their agreement. The offer becomes "In the shop" and links to the product.
 */
const CATEGORY: Record<string, ProductCategory> = {
  clothing: "clothing",
  bags: "bags",
  home: "home",
  books: "stationery",
};

export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  const id = routeId(getRouterParam(event, "id"));
  const { data: offer } = id
    ? await staff.db
        .from("item_donations")
        .select(
          "id, reference, status, item_name, payload, contact_name, product_id, item_donation_files(kind, storage_path)",
        )
        .eq("id", id)
        .maybeSingle()
    : { data: null };
  if (!offer) return apiFail("Offer not found.");
  if (offer.product_id) return apiFail("A product was already made from this offer.");
  if (!canConvert(offer.status)) return apiFail("Accept the offer first.");

  const p = (offer.payload ?? {}) as Record<string, unknown>;
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const name = text(offer.item_name, 120) || "Donated item";
  const description = text(p.description, 5000);
  const quantity = Number(p.quantity);

  // A free web address: "school-bag", then "school-bag-2", …
  const base = slugify(name) || "donated-item";
  let slug = base;
  for (let n = 2; n < 50; n++) {
    const { data: taken } = await staff.db
      .from("products")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (!taken) break;
    slug = `${base.slice(0, 74)}-${n}`;
  }

  const { data: product, error } = await staff.db
    .from("products")
    .insert({
      slug,
      name,
      category: CATEGORY[text(p.category, 30)] ?? "gifts",
      price_kobo: 0,
      summary: description.split(/(?<=[.!?])\s/)[0]?.slice(0, 200) ?? "",
      description,
      details: [],
      donor_name: text(p.organisation, 120) || text(offer.contact_name, 120) || null,
      show_donor: false,
      item_donation_id: offer.id,
      status: "draft",
    })
    .select("id")
    .single();
  if (error) return apiFail("We couldn't create the product just now.");
  await syncVariants(staff.db, product.id, [
    {
      colour: "",
      colourHex: "",
      size: "",
      stock: Number.isInteger(quantity) && quantity > 0 ? Math.min(quantity, 100_000) : 1,
    },
  ]);

  // Copy the donor's photos (not receipts) into the shop's public photos.
  let copied = 0;
  for (const f of offer.item_donation_files.filter((x) => x.kind === "photo")) {
    const { data: blob } = await staff.db.storage.from("private-uploads").download(f.storage_path);
    if (!blob) continue;
    const data = Buffer.from(await blob.arrayBuffer());
    const type = sniffImage(data);
    if (!type) continue;
    const added = await addProductPhoto(staff.db, product.id, data, type, name);
    if ("id" in added) copied++;
  }

  const { data: moved } = await staff.db
    .from("item_donations")
    .update({ status: "listed", product_id: product.id })
    .eq("id", offer.id)
    .eq("status", offer.status)
    .select("id");
  if (!moved?.length) {
    // Someone changed the offer meanwhile: undo, so nothing is half-made.
    const { data: imgs } = await staff.db
      .from("product_images")
      .select("storage_path")
      .eq("product_id", product.id);
    await staff.db.from("products").delete().eq("id", product.id);
    if (imgs?.length)
      await staff.db.storage.from(PRODUCT_PHOTO_BUCKET).remove(imgs.map((i) => i.storage_path));
    return apiFail("Someone else just changed this offer. Please reload.");
  }
  await audit(
    event,
    staff,
    "item_offer.convert",
    "item_donations",
    offer.id,
    { status: offer.status },
    { product: product.id, photos: copied },
  );
  return adminOk({ productId: product.id, photos: copied });
});
