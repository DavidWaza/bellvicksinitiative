import { randomBytes } from "node:crypto";
import {
  blockedReason,
  priceLines,
  shopCheckoutSchema,
  shopTotals,
  type ShopCheckoutRequest,
} from "../../../app/features/site/shop/domain/shop-checkout";
import { MAX_BAG_LINES } from "../../../app/features/site/shop/domain/shop-types";
import type { ShopOrderMeta } from "../../utils/shop-order";

/**
 * POST /api/shop/checkout — starts a Paystack payment for a Giving Shop bag. Every line is priced
 * HERE from the catalogues (never from the browser) and checked against the shop's switches
 * (sample products aren't sold until they're live). The whole order goes to Paystack as metadata.
 * The buyer returns to /shop/checkout/complete, which verifies the payment on our server.
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event);
  if (!config.paystackSecretKey)
    return apiFail("Online payment isn't switched on yet. Please contact us.");

  const body = await readBody<ShopCheckoutRequest>(event).catch(() => null);
  const sent = Array.isArray(body?.lines) ? body!.lines : [];
  const lines = priceLines(sent);
  // A line that couldn't be priced: no longer sold, or clothing without a size.
  if (lines.length < Math.min(sent.length, MAX_BAG_LINES))
    return apiFail(
      "Something in your bag is out of date or missing a size. Please check your bag and try again.",
    );
  const settings = shopSettings();
  const blocked = blockedReason(lines, settings);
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

  const ip = clientIp(event);
  const hour = Math.floor(Date.now() / 3_600_000);
  if ((await kvIncr(`limit:shop:${ip}:${hour}`, 3600)) > 20)
    return apiFail("Too many attempts just now. Please try again in an hour, or contact us.");

  const totals = shopTotals(lines, settings);
  const reference =
    `${SHOP_REF_PREFIX}${Date.now().toString(36)}-${randomBytes(8).toString("hex")}`.toUpperCase();
  const shop: ShopOrderMeta = { lines, totals, customer };
  const summary = (kind: "self" | "gift") =>
    lines
      .filter((l) => l.kind === kind)
      .map((l) => `${l.quantity}× ${l.name}`)
      .join("; ");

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
            { display_name: "For the buyer", variable_name: "for_buyer", value: summary("self") || "—" },
            { display_name: "Gifts for children", variable_name: "gifts", value: summary("gift") || "—" },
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

  if (!res?.status || !res.data?.authorization_url)
    return apiFail("We couldn't start the payment just now. Please try again in a moment.");
  return {
    status: true as const,
    message: "",
    data: { reference, authorizationUrl: res.data.authorization_url },
  };
});
