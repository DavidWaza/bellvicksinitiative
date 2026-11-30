import { randomUUID } from "node:crypto";
import type { VariantInput } from "../../app/features/admin/products/domain/product-form";
import type { AdminProduct } from "../../app/features/admin/products/domain/product-types";

/**
 * Helpers for server/api/admin/products/* and item-offers/convert. Every query runs AS the staff
 * member (`db` from requireStaff), so the database's own rules apply too.
 */
export const PRODUCT_PHOTO_BUCKET = "product-images";

/** The product as the editor needs it, or null. */
export async function loadAdminProduct(db: Db, id: string): Promise<AdminProduct | null> {
  const { data: p } = await db
    .from("products")
    .select(
      "id, slug, name, status, category, price_kobo, summary, description, details, badge, donor_name, show_donor, sort, item_donation_id, updated_at, product_images(id, storage_path, alt, sort), product_variants(id, colour, colour_hex, size, stock, reserved, sort)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!p) return null;
  // Shop managers can't read orders: the database tells them only how many include this product.
  const [{ data: count }, offer] = await Promise.all([
    db.rpc("product_order_count", { p_product: id }),
    p.item_donation_id
      ? db.from("item_donations").select("id, reference").eq("id", p.item_donation_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    status: p.status,
    category: p.category,
    priceNgn: p.price_kobo / 100,
    summary: p.summary,
    description: p.description,
    details: p.details.join("\n"),
    badge: p.badge ?? "",
    donorName: p.donor_name ?? "",
    showDonor: p.show_donor,
    sort: p.sort,
    images: [...p.product_images]
      .sort((a, b) => a.sort - b.sort)
      .map((i) => ({ id: i.id, url: productPhotoUrl(i.storage_path), alt: i.alt })),
    variants: [...p.product_variants]
      .sort((a, b) => a.sort - b.sort)
      .map((v) => ({
        id: v.id,
        colour: v.colour,
        colourHex: v.colour_hex ?? "",
        size: v.size,
        stock: v.stock,
        reserved: v.reserved,
      })),
    itemOffer: offer.data ? { id: offer.data.id, reference: offer.data.reference } : null,
    orderCount: count ?? 0,
    updatedAt: p.updated_at,
  };
}

const optionName = (v: { colour: string; size: string }) =>
  [v.colour, v.size && `size ${v.size}`].filter(Boolean).join(", ") || "The only option";

/**
 * Makes the product's options match `wanted` (in that order). Stock can never go below what
 * unpaid checkouts hold, and an option with units held can't be removed. Returns "" or a message.
 */
export async function syncVariants(db: Db, productId: string, wanted: VariantInput[]): Promise<string> {
  const { data: existing, error } = await db
    .from("product_variants")
    .select("id, colour, size, reserved")
    .eq("product_id", productId);
  if (error) return "We couldn't read the options just now.";
  const byId = new Map(existing.map((v) => [v.id, v]));

  for (const w of wanted) {
    if (w.id && !byId.has(w.id)) return "An option was changed elsewhere. Please reload the page.";
    const held = w.id ? byId.get(w.id)!.reserved : 0;
    if (w.stock !== null && w.stock !== undefined && w.stock < held)
      return `${optionName({ colour: w.colour, size: w.size })}: ${held} are held by unpaid checkouts, so stock can't go below ${held}.`;
  }
  const keep = new Set(wanted.map((w) => w.id).filter(Boolean));
  const removed = existing.filter((v) => !keep.has(v.id));
  const blocked = removed.find((v) => v.reserved > 0);
  if (blocked)
    return `${optionName(blocked)} can't be removed while unpaid checkouts hold ${blocked.reserved}. Try again later.`;

  if (removed.length) {
    const { error: e } = await db.from("product_variants").delete().in("id", removed.map((v) => v.id));
    if (e)
      return e.code === "23503"
        ? "An option that has been ordered can't be removed. Set its stock to 0 instead."
        : "We couldn't remove an option just now.";
  }
  for (const [sort, w] of wanted.entries()) {
    const row = {
      colour: w.colour ?? "",
      colour_hex: w.colourHex || null,
      size: w.size ?? "",
      stock: w.stock ?? null,
      sort,
    };
    const { error: e } = w.id
      ? await db.from("product_variants").update(row).eq("id", w.id).eq("product_id", productId)
      : await db.from("product_variants").insert({ ...row, product_id: productId });
    if (e)
      return e.code === "23505"
        ? "Each colour and size pair can only appear once."
        : `We couldn't save ${optionName(row)} just now.`;
  }
  return "";
}

/** The file's real type from its first bytes (never trust the name or the browser's label). */
export function sniffImage(data: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (data.length > 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "image/jpeg";
  if (data.length > 8 && data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return "image/png";
  if (data.length > 12 && data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP")
    return "image/webp";
  return null;
}

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

/**
 * Stores a product photo (as the staff member) and adds it after the product's other photos.
 * Returns the new image's id, or a message.
 */
export async function addProductPhoto(
  db: Db,
  productId: string,
  data: Buffer,
  type: keyof typeof EXT,
  alt: string,
): Promise<{ id: string } | { error: string }> {
  const path = `products/${productId}/${randomUUID()}.${EXT[type]}`;
  const { error: upErr } = await db.storage
    .from(PRODUCT_PHOTO_BUCKET)
    .upload(path, data, { contentType: type, upsert: false, cacheControl: "31536000" });
  if (upErr) return { error: "We couldn't upload that photo just now." };
  const { data: last } = await db
    .from("product_images")
    .select("sort")
    .eq("product_id", productId)
    .order("sort", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data: row, error } = await db
    .from("product_images")
    .insert({ product_id: productId, storage_path: path, alt: alt.slice(0, 200), sort: (last?.sort ?? -1) + 1 })
    .select("id")
    .single();
  if (error) {
    await db.storage.from(PRODUCT_PHOTO_BUCKET).remove([path]);
    return { error: "We couldn't save that photo just now." };
  }
  return { id: row.id };
}

/** A UUID from a route parameter, or "" (so a bad id is "not found", never a database error). */
export const routeId = (value: string | undefined) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value ?? "") ? value! : "";

/** A "Give to a child" item's database row from the admin form. */
export function giftItemRow(input: {
  slug: string;
  name: string;
  quantityText: string;
  priceNgn: number;
  blurb: string;
  icon: string;
  tone: string;
  active: boolean;
  sort: number;
}) {
  return {
    slug: input.slug,
    name: input.name,
    quantity_text: input.quantityText,
    price_kobo: Math.round(input.priceNgn * 100),
    blurb: input.blurb,
    icon: input.icon,
    tone: input.tone,
    active: input.active,
    sort: input.sort,
  };
}
