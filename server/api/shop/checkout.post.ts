import { randomBytes } from "node:crypto";
import {
  blockedReason,
  checkLines,
  shopCheckoutSchema,
  shopTotals,
  type ShopCheckoutRequest,
} from "../../../app/features/site/shop/domain/shop-checkout";
import { MAX_BAG_LINES } from "../../../app/features/site/shop/domain/shop-types";
import type { ShopOrderMeta } from "../../utils/shop-order";

/**
 * POST /api/shop/checkout — starts a Paystack payment for a Giving Shop bag.
 *   1. Every line is priced HERE from the catalogue as it is now in the database (never from the
 *      browser), with stock checked.
 *   2. The order is saved as PENDING with its lines.
 *   3. Stock is RESERVED for every line at once (all or nothing), so two buyers can't both pay for
 *      the last one. If Paystack then fails, the reservation is released.
 * Unpaid orders are abandoned after 24 h and their stock released (/api/cron/abandoned-checkouts).
 * The whole order also goes to Paystack as metadata. The buyer returns to /shop/checkout/complete,
 * which verifies the payment on our server.
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event);
  if (!config.paystackSecretKey)
    return apiFail("Online payment isn't switched on yet. Please contact us.");

  const ip = clientIp(event);
  const hour = Math.floor(Date.now() / 3_600_000);
  if ((await kvIncr(`limit:shop:${ip}:${hour}`, 3600)) > 20)
    return apiFail("Too many attempts just now. Please try again in an hour, or contact us.");

  const body = await readBody<ShopCheckoutRequest>(event).catch(() => null);
  const sent = Array.isArray(body?.lines) ? body!.lines.slice(0, MAX_BAG_LINES) : [];
  const catalogue = await readCatalogue().catch((e) => {
    // oxlint-disable-next-line no-console
    console.error("[shop checkout] catalogue", e);
    return null;
  });
  if (!catalogue)
    return apiFail("We couldn't start the payment just now. Please try again in a moment.");
  const { priced: lines, problems } = checkLines(sent, catalogue);
  // Something sold out, changed or was removed since the bag was filled: the buyer decides.
  if (problems.length || lines.length < sent.length)
    return apiFail(
      `${problems[0] ?? "Something in your bag has changed."} Please check your bag and try again.`,
    );
  const blocked = blockedReason(lines, catalogue.settings);
  if (blocked) return apiFail(blocked);

  let customer;
  try {
    customer = await shopCheckoutSchema.validate(
      { ...body?.customer, needsDelivery: lines.some((l) => l.kind === "self") },
      { stripUnknown: true },
    );
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check your details.");
  }

  const totals = shopTotals(lines, catalogue.settings);
  const reference =
    `${SHOP_REF_PREFIX}${Date.now().toString(36)}-${randomBytes(8).toString("hex")}`.toUpperCase();
  const shop: ShopOrderMeta = { lines, totals, customer };
  const summary = (kind: "self" | "gift") =>
    lines
      .filter((l) => l.kind === kind)
      .map((l) => `${l.quantity}× ${l.name}`)
      .join("; ");

  // Records first: the order as PENDING with its lines (product, variant and gift ids), then the
  // stock reservation. Items for yourself need both: without them we could sell stock twice.
  const kobo = (naira: number) => Math.round(naira * 100);
  const hasSelf = lines.some((l) => l.kind === "self");
  const orderId = await saveRecord("orders", {
    reference,
    kind: "shop",
    customer_name: customer.fullName,
    customer_email: customer.email,
    customer_phone: customer.phone,
    delivery: hasSelf
      ? {
          address: customer.address,
          city: customer.city,
          state: customer.state,
          country: "Nigeria",
        }
      : { gifts_only: true },
    notes: customer.giftMessage ? `Message with the gift: ${customer.giftMessage}` : "",
    subtotal_kobo: kobo(totals.subtotal),
    delivery_kobo: kobo(totals.delivery),
    total_kobo: kobo(totals.total),
  });
  const linesSaved =
    orderId !== null &&
    (
      await saveRecords(
        "order_lines",
        lines.map((l) => ({
          order_id: orderId,
          line_kind: l.kind === "gift" ? ("gift" as const) : ("product" as const),
          product_id: l.productId ?? null,
          variant_id: l.variantId ?? null,
          gift_item_id: l.giftId ?? null,
          title: l.name,
          quantity: l.quantity,
          unit_kobo: kobo(l.price),
          options: { slug: l.slug, colour: l.colour ?? null, size: l.size ?? null } as never,
        })),
      )
    ).length === lines.length;
  if (hasSelf) {
    if (!orderId || !linesSaved) {
      if (orderId) await deleteUnstartedOrder(orderId);
      return apiFail("We couldn't start the payment just now. Please try again in a moment.");
    }
    if (!(await reserveOrderStock(orderId))) {
      await deleteUnstartedOrder(orderId);
      return apiFail(
        "Someone has just bought the last of something in your bag. Please check your bag and try again.",
      );
    }
  }

  const res = await paystackApi<{ status: boolean; data?: { authorization_url: string } }>(
    "/transaction/initialize",
    {
      method: "POST",
      body: {
        email: customer.email,
        amount: Math.round(totals.total * 100), // kobo
        currency: "NGN",
        reference,
        callback_url: `${siteOrigin(event)}/shop/checkout/complete`,
        metadata: {
          custom_fields: [
            { display_name: "Buyer", variable_name: "buyer", value: customer.fullName },
            { display_name: "Phone", variable_name: "phone", value: customer.phone },
            {
              display_name: "For the buyer",
              variable_name: "for_buyer",
              value: summary("self") || "—",
            },
            {
              display_name: "Gifts for children",
              variable_name: "gifts",
              value: summary("gift") || "—",
            },
          ],
          shop,
        },
      },
    },
  ).catch((e) => {
    // oxlint-disable-next-line no-console
    console.error("[shop checkout]", e?.data ?? e);
    return null;
  });

  if (!res?.status || !res.data?.authorization_url) {
    if (orderId) await abandonOrder(orderId, "Paystack couldn't start the payment");
    return apiFail("We couldn't start the payment just now. Please try again in a moment.");
  }

  return {
    status: true as const,
    message: "",
    data: { reference, authorizationUrl: res.data.authorization_url },
  };
});
