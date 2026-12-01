import {
  GIFT_FALLBACK,
  GIFT_ICONS,
  GIFT_ITEMS,
  GIFT_TONES,
  type GiftItem,
} from "../../app/features/site/shop/domain/gift-items";
import type {
  Catalogue,
  Product,
  ProductColour,
  ShopCategory,
  ShopSettings,
} from "../../app/features/site/shop/domain/shop-types";
import type { ImageSlot } from "../../app/shared/image";
import { toPublicSettings } from "../../app/shared/site-settings";

/**
 * The Giving Shop's catalogue, read on the server (docs/backend-architecture.md §7.2).
 *
 *   readCatalogue()    straight from the database: published products with their photos and
 *                      stock, active "Give to a child" items, the delivery fee (Settings). Checkout uses this
 *                      (prices and stock as they are NOW).
 *   cachedCatalogue()  the same, cached for 30 s (stale-while-revalidate): the public pages.
 *
 * Without the database (dbEnabled() false) the shop has no products and the built-in gift list
 * (GIFT_ITEMS, same as supabase/seed.sql). Nothing is ever invented.
 */
const PHOTO_BUCKET = "product-images";

/** The public address of a product photo in Storage. */
export function productPhotoUrl(path: string): string {
  const base = String(useRuntimeConfig().supabaseUrl).replace(/\/+$/, "");
  return `${base}/storage/v1/object/public/${PHOTO_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/** Without the database: no products, BGAI's gift list, delivery not set. */
const BUILT_IN: () => Catalogue = () => ({
  products: [],
  gifts: GIFT_ITEMS,
  settings: { deliveryNgn: -1 },
});

const isIcon = (s: string): s is GiftItem["icon"] => (GIFT_ICONS as readonly string[]).includes(s);
const isTone = (s: string): s is GiftItem["tone"] => (GIFT_TONES as readonly string[]).includes(s);
const BADGES = ["New", "Bestseller", "Limited"] as const;

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  details: string[];
  category: ShopCategory;
  price_kobo: number;
  badge: string | null;
  donor_name: string | null;
  show_donor: boolean;
  product_images: { storage_path: string; alt: string; sort: number }[];
  product_variants: {
    id: string;
    colour: string;
    colour_hex: string | null;
    size: string;
    stock: number | null;
    reserved: number;
    sort: number;
  }[];
}

function toProduct(r: ProductRow): Product {
  const images: ImageSlot[] = [...r.product_images]
    .sort((a, b) => a.sort - b.sort)
    .map((i) => {
      const url = productPhotoUrl(i.storage_path);
      return {
        slot: url,
        src: url,
        alt: i.alt || r.name,
        consent: "not-required",
        source: "bellvicks",
      };
    });
  const variants = [...r.product_variants].sort((a, b) => a.sort - b.sort);
  const colours: ProductColour[] = [];
  for (const v of variants)
    if (v.colour && !colours.some((c) => c.name === v.colour))
      colours.push({ name: v.colour, hex: v.colour_hex ?? "#d9d4c7" });
  const sizes = [...new Set(variants.map((v) => v.size).filter(Boolean))];
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    category: r.category,
    price: r.price_kobo / 100,
    summary: r.summary,
    description: r.description
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean),
    details: r.details.filter(Boolean),
    image: images[0] ?? { slot: "", alt: r.name, consent: "not-required", source: "none" },
    images,
    colours,
    sizes: sizes.length ? sizes : undefined,
    variants: variants.map((v) => ({
      id: v.id,
      colour: v.colour,
      size: v.size,
      available: v.stock === null ? null : Math.max(0, v.stock - v.reserved),
    })),
    badge: BADGES.find((b) => b === r.badge),
    donor: r.show_donor && r.donor_name ? r.donor_name : undefined,
  };
}

/** The catalogue as it is right now. Throws when the database can't be read. */
export async function readCatalogue(): Promise<Catalogue> {
  if (!dbEnabled()) return BUILT_IN();
  const db = serviceClient();
  const [products, gifts, values] = await Promise.all([
    db
      .from("products")
      .select(
        "id, slug, name, summary, description, details, category, price_kobo, badge, donor_name, show_donor, product_images(storage_path, alt, sort), product_variants(id, colour, colour_hex, size, stock, reserved, sort)",
      )
      .eq("status", "published")
      .order("sort")
      .order("created_at", { ascending: false })
      .limit(500),
    db
      .from("gift_items")
      .select("id, slug, name, quantity_text, price_kobo, blurb, icon, tone")
      .eq("active", true)
      .order("sort"),
    readSettings(),
  ]);
  if (products.error) throw products.error;
  if (gifts.error) throw gifts.error;

  const settings: ShopSettings = toPublicSettings(values).shop;
  return {
    products: (products.data as unknown as ProductRow[]).map(toProduct),
    gifts: gifts.data.map((g) => ({
      id: g.id,
      slug: g.slug,
      name: g.name,
      quantity: g.quantity_text || undefined,
      price: g.price_kobo / 100,
      blurb: g.blurb,
      icon: isIcon(g.icon) ? g.icon : GIFT_FALLBACK.icon,
      tone: isTone(g.tone) ? g.tone : GIFT_FALLBACK.tone,
    })),
    settings,
  };
}

/** The public pages' copy: cached 30 s, then refreshed in the background. */
const cachedCatalogue = defineCachedFunction(readCatalogue, {
  name: "shop-catalogue",
  maxAge: 30,
  swr: true,
  getKey: () => "all",
});

/** For pages: the cached catalogue, or (database unreachable) gifts only, logged. */
export async function publicCatalogue(): Promise<Catalogue> {
  try {
    return await cachedCatalogue();
  } catch (e) {
    // oxlint-disable-next-line no-console
    console.error("[shop catalogue]", e);
    return BUILT_IN();
  }
}
