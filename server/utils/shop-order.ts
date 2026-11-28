import type {
  PricedLine,
  ShopCustomer,
  ShopSettings,
  ShopTotals,
} from "../../app/features/site/shop/domain/shop-checkout";

/**
 * Paid Giving Shop orders. The whole order (priced lines, totals, buyer) travels with the payment
 * as Paystack metadata, so it's in the Paystack dashboard too. Once a payment is confirmed (the
 * buyer's return to /shop/checkout/complete or Paystack's webhook, whichever comes first) the shop
 * inbox gets ONE email and the buyer ONE receipt (shared-store markers, see kv.ts).
 *
 * Gift lines are paid for by the buyer and GIVEN TO CHILDREN: the emails say so plainly.
 */
export const SHOP_REF_PREFIX = "BVSH-";

export interface ShopOrderMeta {
  lines: PricedLine[];
  totals: ShopTotals;
  customer: ShopCustomer;
}

export interface ShopTransaction {
  status: string;
  amount: number;
  currency: string;
  reference: string;
  customer?: { email?: string };
  metadata?: { shop?: ShopOrderMeta };
}

/** Settings from runtime config. Env overrides arrive as strings, so read both forms. */
export function shopSettings(): ShopSettings {
  const pub = useRuntimeConfig().public;
  const fee = pub.shopDeliveryNgn as unknown;
  const live = pub.shopProductsLive as unknown;
  return {
    productsLive: live === true || live === "1" || live === 1,
    deliveryNgn:
      fee === "" || fee === null || fee === undefined || Number.isNaN(Number(fee)) ? -1 : Number(fee),
  };
}

export function isGenuineShopOrder(tx: ShopTransaction | undefined): tx is ShopTransaction {
  const t = tx?.metadata?.shop?.totals;
  return Boolean(
    tx &&
    t &&
    tx.reference.startsWith(SHOP_REF_PREFIX) &&
    tx.status === "success" &&
    tx.currency === "NGN" &&
    tx.amount === Math.round(t.total * 100),
  );
}

const naira = (n: number | undefined) => `₦${Number(n ?? 0).toLocaleString("en-NG")}`;
const MONTH = 30 * 24 * 60 * 60;
const lineText = (l: PricedLine) =>
  `${l.quantity}× ${l.name}${l.colour ? ` (${[l.colour, l.size && `size ${l.size}`].filter(Boolean).join(", ")})` : ""} · ${naira(l.total)}`;

/** The shop inbox: everything needed to fulfil the order. */
async function emailTeam(tx: ShopTransaction): Promise<void> {
  const marker = `shop:emailed:${tx.reference}`;
  if (!(await kvSetIfAbsent(marker, MONTH))) return;
  const { lines, totals, customer: c } = tx.metadata!.shop!;
  const self = lines.filter((l) => l.kind === "self");
  const gifts = lines.filter((l) => l.kind === "gift");
  const kinds = [self.length && "to deliver", gifts.length && "gifts for children"].filter(Boolean).join(" + ");
  try {
    await sendSiteEmail({
      inbox: "shop",
      subject: `PAID Giving Shop order ${tx.reference}: ${naira(totals.total)} (${kinds}) from ${c.fullName}`,
      title: "New paid order: The Giving Shop",
      replyTo: c.email,
      fields: [
        ["Reference", tx.reference],
        ["Status", "Paid and confirmed with Paystack"],
        ["Total paid", naira(tx.amount / 100)],
        ...(self.length
          ? ([
              ["Items for the buyer", "", "heading"],
              ["To deliver", self.map(lineText).join("\n")],
              ["Delivery fee", totals.delivery === 0 ? "Free" : naira(totals.delivery)],
              ["Deliver to", [c.address, c.city, c.state, "Nigeria"].filter(Boolean).join(", ")],
            ] as const)
          : []),
        ...(gifts.length
          ? ([
              ["Gifts for children (donated, not delivered to the buyer)", "", "heading"],
              ["To give to children", gifts.map(lineText).join("\n")],
              ["Gift value", naira(totals.gifts)],
              ["Message with the gift", c.giftMessage],
            ] as const)
          : []),
        ["Buyer", "", "heading"],
        ["Name", c.fullName],
        ["Email", c.email],
        ["Phone", c.phone],
      ] as never,
    });
  } catch (e) {
    await kvDel(marker).catch(() => undefined);
    // oxlint-disable-next-line no-console
    console.error("[shop order email]", tx.reference, (e as { data?: unknown })?.data ?? e);
  }
}

/** The buyer's receipt. Replies go to the shop inbox. */
async function emailBuyer(tx: ShopTransaction): Promise<void> {
  const { lines, totals, customer: c } = tx.metadata!.shop!;
  const to = (c.email || tx.customer?.email || "").trim();
  if (!to) return;
  const marker = `shop:receipt:${tx.reference}`;
  if (!(await kvSetIfAbsent(marker, MONTH))) return;

  const config = useRuntimeConfig();
  const site = String(config.public.siteUrl).replace(/\/$/, "");
  const first = c.fullName.trim().split(/\s+/)[0] || "there";
  const self = lines.filter((l) => l.kind === "self");
  const gifts = lines.filter((l) => l.kind === "gift");
  const e = escapeHtml;
  const rows = (list: PricedLine[]) =>
    list
      .map(
        (l) => `<tr><td style="padding:8px 0;border-bottom:1px solid #ece3d6;font-size:15px"><strong style="color:#0f3526">${e(l.name)}</strong>${l.colour ? `<br><span style="color:#625a4c;font-size:13px">${e([l.colour, l.size && `Size ${l.size}`].filter(Boolean).join(" · "))}</span>` : ""}</td><td style="padding:8px 0;border-bottom:1px solid #ece3d6;text-align:right;white-space:nowrap">× ${l.quantity}</td><td style="padding:8px 0 8px 12px;border-bottom:1px solid #ece3d6;text-align:right;white-space:nowrap">${naira(l.total)}</td></tr>`,
      )
      .join("");
  const giftNote = gifts.length
    ? `<p style="margin:0 0 8px;font-size:15px;line-height:1.6">Your gift${gifts.length > 1 || gifts[0]!.quantity > 1 ? "s" : ""} will be given to children who need ${gifts.length > 1 || gifts[0]!.quantity > 1 ? "them" : "it"}. Nothing will be sent to you for these, except our thanks.</p>`
    : "";
  const selfNote = self.length
    ? `<p style="margin:0 0 8px;font-size:15px;line-height:1.6">We'll be in touch to deliver your items to ${e([c.address, c.city, c.state].filter(Boolean).join(", "))}.</p>`
    : "";

  const html = `<!doctype html><html><body style="margin:0;background:#fffbf5;font-family:Arial,Helvetica,sans-serif;color:#1d1a15">
<div style="max-width:560px;margin:0 auto;padding:28px 20px">
  <div style="text-align:center"><img src="${site}/brand/logo-160.png" width="64" height="64" alt="Bellvicks Initiative" style="display:inline-block"></div>
  <div style="background:#ffffff;border-radius:20px;padding:28px 24px;margin-top:16px">
    <p style="margin:0;display:inline-block;background:#e3f1e8;color:#0f3526;font-weight:bold;font-size:13px;padding:6px 12px;border-radius:999px">✓ Payment successful</p>
    <h1 style="margin:16px 0 8px;font-size:24px;color:#0f3526">Thank you, ${e(first)}!</h1>
    <p style="margin:0 0 8px;font-size:15px;line-height:1.6">Your payment of <strong>${naira(tx.amount / 100)}</strong> to The Giving Shop was successful. Every item in our shop is donated, and the proceeds go to humanitarian work for children and communities across Nigeria.</p>
    ${giftNote}${selfNote}
    ${self.length ? `<h2 style="margin:18px 0 4px;font-size:16px;color:#0f3526">For you</h2><table role="presentation" style="width:100%;border-collapse:collapse">${rows(self)}</table>` : ""}
    ${gifts.length ? `<h2 style="margin:18px 0 4px;font-size:16px;color:#c0392b">♥ Given to children</h2><table role="presentation" style="width:100%;border-collapse:collapse">${rows(gifts)}</table>` : ""}
    <table role="presentation" style="width:100%;border-collapse:collapse;margin-top:10px;font-size:14px;color:#4b4439">
      ${self.length ? `<tr><td style="padding:3px 0">Delivery</td><td style="padding:3px 0;text-align:right">${totals.delivery === 0 ? "Free" : naira(totals.delivery)}</td></tr>` : ""}
      <tr><td style="padding:8px 0 0;font-size:16px;font-weight:bold;color:#1d1a15">Total paid</td><td style="padding:8px 0 0;text-align:right;font-size:16px;font-weight:bold;color:#1d1a15">${naira(tx.amount / 100)}</td></tr>
    </table>
    <p style="margin:22px 0 0;font-size:13px;color:#625a4c">Order reference: <strong>${e(tx.reference)}</strong></p>
  </div>
  <p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:#625a4c;text-align:center">Questions about your order? Just reply to this email.<br>Bellvicks Global Aid Initiative · <a href="${site}" style="color:#0f3526">bellvicksinitiative.org</a></p>
</div></body></html>`;

  const text = [
    `Thank you, ${first}!`,
    "",
    `Your payment of ${naira(tx.amount / 100)} to The Giving Shop was successful. Every item in our shop is donated, and the proceeds go to humanitarian work for children and communities across Nigeria.`,
    ...(gifts.length ? ["", "Given to children (nothing is sent to you for these):", ...gifts.map((l) => `- ${lineText(l)}`)] : []),
    ...(self.length
      ? ["", "For you:", ...self.map((l) => `- ${lineText(l)}`), `Delivery: ${totals.delivery === 0 ? "Free" : naira(totals.delivery)}`, `Delivering to: ${[c.address, c.city, c.state].filter(Boolean).join(", ")}`]
      : []),
    "",
    `Total paid: ${naira(tx.amount / 100)}`,
    `Order reference: ${tx.reference}`,
    "",
    "Questions about your order? Just reply to this email.",
  ].join("\n");

  try {
    await sendCustomerEmail({
      to,
      subject: `Payment successful: your Giving Shop order (${tx.reference})`,
      html,
      text,
      replyTo: String(config.shopEmail || config.donationsEmail || config.contactEmail || "") || undefined,
    });
  } catch (err) {
    await kvDel(marker).catch(() => undefined);
    // oxlint-disable-next-line no-console
    console.error("[shop receipt]", tx.reference, (err as { data?: unknown })?.data ?? err);
  }
}

export async function handlePaidShopOrder(tx: ShopTransaction): Promise<void> {
  await Promise.allSettled([emailTeam(tx), emailBuyer(tx)]);
}
