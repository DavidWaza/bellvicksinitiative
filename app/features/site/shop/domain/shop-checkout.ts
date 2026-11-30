import * as yup from "yup";
import { giftBySlug } from "./gift-items";
import {
  MAX_BAG_LINES,
  MAX_LINE_QUANTITY,
  type Catalogue,
  type Product,
  type ProductVariant,
  type ShopSettings,
} from "./shop-types";

/**
 * Giving Shop checkout (Paystack). The SERVER prices every order from the catalogue it reads from
 * the database at that moment, never from the browser. The bag and checkout pages run the same
 * rules on the catalogue they were given, so what the buyer sees matches what they're charged.
 * Two kinds of line:
 *   - "self": a donated product the buyer keeps (delivered to them);
 *   - "gift": a school item the buyer pays for and Bellvicks gives to a child (nothing delivered).
 * "For yourself" orders need the delivery fee to be set (settings.deliveryNgn ≥ 0).
 */
export interface ShopCheckoutLine {
  kind: "self" | "gift";
  slug: string;
  quantity: number;
  colour?: string;
  size?: string;
}

export interface PricedLine extends ShopCheckoutLine {
  name: string;
  price: number;
  total: number;
  /** Database ids (server use; absent for the built-in gift list). */
  productId?: string;
  variantId?: string;
  giftId?: string;
}

export interface ShopTotals {
  items: number;
  subtotal: number;
  /** Delivery for "self" lines; 0 when there are none. */
  delivery: number;
  total: number;
  /** Subtotal of gift lines (what goes to children). */
  gifts: number;
}

export const productBySlug = (catalogue: Catalogue, slug: string): Product | null =>
  catalogue.products.find((p) => p.slug === slug) ?? null;

/** The variant for a colour/size choice. Empty strings mean "no choice" (one-variant products). */
export function variantFor(
  product: Product,
  colour?: string,
  size?: string,
): ProductVariant | null {
  return (
    product.variants.find((v) => v.colour === (colour ?? "") && v.size === (size ?? "")) ??
    // A product without colour choices: any colour in the bag line is ignored.
    (product.colours.length <= 1
      ? (product.variants.find((v) => v.size === (size ?? "")) ?? null)
      : null)
  );
}

/** Can any of this product be bought right now? */
export const inStock = (product: Product) =>
  product.variants.some((v) => v.available === null || v.available > 0);

function label(l: { name: string; colour?: string; size?: string }): string {
  const options = [l.colour, l.size && `size ${l.size}`].filter(Boolean).join(", ");
  return options ? `${l.name} (${options})` : l.name;
}

/**
 * Prices bag lines against the catalogue. Lines that can't be bought are left out and explained
 * in `problems` (no longer sold, a size missing, or not enough left).
 */
export function checkLines(
  lines: ShopCheckoutLine[],
  catalogue: Catalogue,
): { priced: PricedLine[]; problems: string[]; byLine: (PricedLine | null)[] } {
  const priced: PricedLine[] = [];
  const problems: string[] = [];
  const byLine: (PricedLine | null)[] = lines.map(() => null);
  for (const [n, l] of lines.slice(0, MAX_BAG_LINES).entries()) {
    const before = priced.length;
    priceOne(l);
    if (priced.length > before) byLine[n] = priced[before]!;
  }
  return { priced, problems, byLine };

  function priceOne(l: ShopCheckoutLine) {
    const qty = Number(l?.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_LINE_QUANTITY) {
      problems.push("A quantity in your bag isn't valid.");
      return;
    }
    if (l.kind === "gift") {
      const g = giftBySlug(catalogue.gifts, String(l.slug));
      if (!g) problems.push("A gift in your bag is no longer offered.");
      else
        priced.push({
          kind: "gift",
          slug: g.slug,
          quantity: qty,
          name: g.name,
          price: g.price,
          total: g.price * qty,
          giftId: g.id,
        });
      return;
    }
    const p = productBySlug(catalogue, String(l.slug));
    if (!p) {
      problems.push("An item in your bag is no longer in the shop.");
      return;
    }
    const v = variantFor(p, l.colour, l.size);
    if (!v) {
      problems.push(`${p.name}: please choose ${p.sizes?.length ? "a size" : "a colour"} again.`);
      return;
    }
    const line = { name: p.name, colour: v.colour || undefined, size: v.size || undefined };
    if (v.available !== null && v.available < qty) {
      problems.push(
        v.available === 0
          ? `${label(line)} has sold out.`
          : `Only ${v.available} of ${label(line)} left: please lower the quantity.`,
      );
      return;
    }
    priced.push({
      kind: "self",
      slug: p.slug,
      quantity: qty,
      ...line,
      price: p.price,
      total: p.price * qty,
      productId: p.id,
      variantId: v.id,
    });
  }
}

export function shopTotals(lines: PricedLine[], settings: ShopSettings): ShopTotals {
  const self = lines.filter((l) => l.kind === "self");
  const subtotal = lines.reduce((n, l) => n + l.total, 0);
  const delivery = self.length ? Math.max(0, settings.deliveryNgn) : 0;
  return {
    items: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal,
    delivery,
    total: subtotal + delivery,
    gifts: lines.filter((l) => l.kind === "gift").reduce((n, l) => n + l.total, 0),
  };
}

/** Why an order can't be paid for yet, or "" when it can. */
export function blockedReason(lines: PricedLine[], settings: ShopSettings): string {
  if (!lines.length) return "Your bag is empty.";
  const hasSelf = lines.some((l) => l.kind === "self");
  if (hasSelf && settings.deliveryNgn < 0)
    return "Delivery for items for yourself isn't set up yet. Gifts for a child can be paid for now.";
  return "";
}

const phone = yup
  .string()
  .trim()
  .required("Enter a phone number.")
  .matches(/^[+()\d\s-]{7,20}$/, {
    excludeEmptyString: true,
    message: "Enter a valid phone number.",
  });

/** Buyer details. The address is only needed when something is delivered (a "self" line). */
export const shopCheckoutSchema = yup.object({
  needsDelivery: yup.boolean().default(false),
  fullName: yup.string().trim().required("Enter your full name.").max(120),
  email: yup
    .string()
    .trim()
    .email("Enter a valid email address.")
    .required("Enter your email.")
    .max(200),
  phone,
  address: yup
    .string()
    .trim()
    .max(300)
    .when("needsDelivery", ([d], s) => (d ? s.required("Enter the delivery address.") : s))
    .default(""),
  city: yup
    .string()
    .trim()
    .max(80)
    .when("needsDelivery", ([d], s) => (d ? s.required("Enter the city or town.") : s))
    .default(""),
  state: yup
    .string()
    .trim()
    .max(80)
    .when("needsDelivery", ([d], s) => (d ? s.required("Enter the state.") : s))
    .default(""),
  /** For gift orders: a note to pass on with the gift (optional). */
  giftMessage: yup.string().trim().max(300, "Please keep it under 300 characters.").default(""),
});
export type ShopCustomer = yup.InferType<typeof shopCheckoutSchema>;

export interface ShopCheckoutRequest {
  customer: ShopCustomer;
  lines: ShopCheckoutLine[];
}

/** What the confirmation page shows after our server has verified the payment. */
export interface PaidShopOrder {
  reference: string;
  /** Partly hidden ("id•••@gmail.com"). */
  email: string;
  name: string;
  total: number;
  lines: { kind: "self" | "gift"; name: string; quantity: number }[];
}
