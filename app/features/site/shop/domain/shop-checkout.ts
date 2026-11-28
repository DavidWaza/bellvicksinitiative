import * as yup from "yup";
import { giftBySlug } from "./gift-items";
import { productBySlug } from "./shop-products";
import { MAX_BAG_LINES, MAX_LINE_QUANTITY } from "./shop-types";

/**
 * Giving Shop checkout (Paystack). The SERVER prices every order from these catalogues and the
 * settings below, never from the browser. Two kinds of line:
 *   - "self": a donated product the buyer keeps (delivered to them);
 *   - "gift": a school item the buyer pays for and Bellvicks gives to a child (nothing delivered).
 *
 * Safety switches (both NUXT_PUBLIC_*, read at build time):
 *   - shopProductsLive: "For yourself" products are SAMPLE content today. They can't be paid for
 *     until real products are loaded and this is set to 1. Gifts (BGAI's own school-items list
 *     and costs) can always be paid for.
 *   - shopDeliveryNgn: delivery fee for "For yourself" orders in Nigeria (0 = free, -1 = not set:
 *     those orders can't be paid for yet).
 */
export interface ShopSettings {
  productsLive: boolean;
  /** Naira; -1 = not set. */
  deliveryNgn: number;
}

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

/** Prices lines from the catalogues. Unknown or invalid lines are dropped. */
export function priceLines(lines: ShopCheckoutLine[]): PricedLine[] {
  return lines.slice(0, MAX_BAG_LINES).flatMap((l): PricedLine[] => {
    const qty = Number(l?.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_LINE_QUANTITY) return [];
    if (l.kind === "gift") {
      const g = giftBySlug(String(l.slug));
      return g ? [{ kind: "gift", slug: g.slug, quantity: qty, name: g.name, price: g.price, total: g.price * qty }] : [];
    }
    const p = productBySlug(String(l.slug));
    if (!p) return [];
    const colour = p.colours.find((c) => c.name === l.colour)?.name ?? p.colours[0]?.name;
    const size = p.sizes?.includes(String(l.size)) ? String(l.size) : undefined;
    if (p.sizes?.length && !size) return [];
    return [{ kind: "self", slug: p.slug, quantity: qty, colour, size, name: p.name, price: p.price, total: p.price * qty }];
  });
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
  if (hasSelf && !settings.productsLive)
    return "Items for yourself can't be bought online just yet. Gifts for a child can: remove the other items, or check back soon.";
  if (hasSelf && settings.deliveryNgn < 0)
    return "Delivery for items for yourself isn't set up yet. Gifts for a child can be paid for now.";
  return "";
}

const phone = yup
  .string()
  .trim()
  .required("Enter a phone number.")
  .matches(/^[+()\d\s-]{7,20}$/, { excludeEmptyString: true, message: "Enter a valid phone number." });

/** Buyer details. The address is only needed when something is delivered (a "self" line). */
export const shopCheckoutSchema = yup.object({
  needsDelivery: yup.boolean().default(false),
  fullName: yup.string().trim().required("Enter your full name.").max(120),
  email: yup.string().trim().email("Enter a valid email address.").required("Enter your email.").max(200),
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
