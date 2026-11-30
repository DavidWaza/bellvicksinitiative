import * as yup from "yup";
import type { Database } from "~/shared/database.types";

/**
 * The Giving Shop's products as staff edit them (admin → Products). ONE schema, used by the editor
 * in the browser and by server/api/admin/products on the server, so the two always agree.
 * Prices are typed in naira and stored in kobo. Stock is per variant (a colour/size pair);
 * blank stock = no limit.
 */
export type PublishStatus = Database["public"]["Enums"]["publish_status"];
export type ProductCategory = Database["public"]["Enums"]["product_category"];
type StaffRole = Database["public"]["Enums"]["staff_role"];

/** Who may manage the shop (the database's own rules say the same). */
export const SHOP_MANAGERS: StaffRole[] = ["owner", "admin", "shop_manager"];

export const PUBLISH_STATUS_LABELS: Record<PublishStatus, string> = {
  draft: "Draft",
  published: "In the shop",
  archived: "Archived",
};
export const PUBLISH_STATUS_TONES: Record<PublishStatus, "sun" | "mint" | "lavender"> = {
  draft: "sun",
  published: "mint",
  archived: "lavender",
};

/** DUPLICATED from features/site/shop/domain/shop-types.ts (SHOP_CATEGORIES): keep in step. */
export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  clothing: "Clothing",
  bags: "Bags",
  home: "Home",
  stationery: "Stationery",
  gifts: "Gifts",
};

export const BADGES = ["New", "Bestseller", "Limited"] as const;

export const MAX_PRODUCT_PHOTOS = 8;
export const MAX_VARIANTS = 40;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** The bucket's own limit is 5 MB; the editor shrinks photos well below it. */
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

/** "Give Hope T-shirt" → "give-hope-tshirt". */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

const variantSchema = yup.object({
  /** Existing variant's id; absent for a new one. */
  id: yup.string().uuid().optional(),
  colour: yup.string().trim().max(40, "Keep colour names under 40 characters.").default(""),
  colourHex: yup
    .string()
    .trim()
    .matches(/^(#[0-9a-fA-F]{6})?$/, "Use a colour like #1f5c43.")
    .default(""),
  size: yup.string().trim().max(20, "Keep sizes under 20 characters.").default(""),
  /** Blank = no limit. */
  stock: yup
    .number()
    .transform((v, raw) => (raw === "" || raw === null || Number.isNaN(v) ? null : v))
    .nullable()
    .integer("Stock must be a whole number.")
    .min(0, "Stock can't be negative.")
    .max(100_000)
    .default(null),
});
export type VariantInput = yup.InferType<typeof variantSchema>;

export const productSchema = yup.object({
  name: yup.string().trim().required("Give the item a name.").max(120),
  slug: yup
    .string()
    .trim()
    .required("Give the item a web address.")
    .max(80)
    .matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single dashes."),
  category: yup
    .mixed<ProductCategory>()
    .oneOf(Object.keys(CATEGORY_LABELS) as ProductCategory[], "Choose a category.")
    .required("Choose a category."),
  priceNgn: yup
    .number()
    .typeError("Enter the price in naira.")
    .required("Enter the price in naira.")
    .min(0, "The price can't be negative.")
    .max(10_000_000),
  summary: yup
    .string()
    .trim()
    .max(200, "Keep the one-line summary under 200 characters.")
    .default(""),
  /** Paragraphs separated by a blank line. */
  description: yup.string().trim().max(5000).default(""),
  /** One short fact per line ("100% cotton"). */
  details: yup.string().trim().max(1000).default(""),
  badge: yup
    .string()
    .oneOf(["", ...BADGES])
    .default(""),
  donorName: yup.string().trim().max(120).default(""),
  /** Name the donor on the product page: only with their agreement. */
  showDonor: yup.boolean().default(false),
  sort: yup.number().integer().min(-1000).max(1000).default(0),
  variants: yup
    .array(variantSchema)
    .min(1, "Add at least one option (leave colour and size blank if there's no choice).")
    .max(MAX_VARIANTS)
    .test("unique", "Each colour and size pair can only appear once.", (list) => {
      const keys = (list ?? []).map((v) => `${v.colour ?? ""}|${v.size ?? ""}`.toLowerCase());
      return new Set(keys).size === keys.length;
    })
    .required(),
});
export type ProductInput = yup.InferType<typeof productSchema>;

/** Why a product can't go into the shop yet, or "" when it can. */
export function publishProblem(p: { priceNgn: number; photos: number; variants: number }): string {
  if (p.priceNgn <= 0) return "Set a price before putting it in the shop.";
  if (p.photos < 1) return "Add at least one photo before putting it in the shop.";
  if (p.variants < 1) return "Add at least one option before putting it in the shop.";
  return "";
}

/** "Lines one per row" ↔ text[] (details). */
export const detailsToList = (text: string) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((l) => l.slice(0, 120));
