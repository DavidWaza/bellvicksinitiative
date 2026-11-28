import type { PaidShopOrder } from "../../../app/features/site/shop/domain/shop-checkout";
import type { ShopTransaction } from "../../utils/shop-order";

/**
 * GET /api/shop/verify?reference=… — asks Paystack whether a Giving Shop order was really paid
 * (never trust the redirect alone). On success the shop inbox and the buyer are emailed, once
 * each. Rate-limited; the reply shows a partly hidden email.
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event);
  const reference = String(getQuery(event).reference ?? "");
  if (
    !config.paystackSecretKey ||
    !reference.startsWith(SHOP_REF_PREFIX) ||
    !/^[A-Z0-9-]{6,60}$/i.test(reference)
  )
    return apiFail("We couldn't find that payment.");

  const ip = clientIp(event);
  const hour = Math.floor(Date.now() / 3_600_000);
  if ((await kvIncr(`limit:verify:${ip}:${hour}`, 3600)) > 30)
    return apiFail("Too many checks just now. Please try again in an hour, or contact us.");

  const res = await paystackApi<{ data?: ShopTransaction }>(
    `/transaction/verify/${encodeURIComponent(reference)}`,
  ).catch(() => null);
  const tx = res?.data;
  if (!tx || tx.status !== "success")
    return apiFail(
      tx?.status === "abandoned" || tx?.status === "failed"
        ? "The payment wasn't completed, so nothing was charged. You can try again from your bag."
        : "We couldn't confirm this payment yet. If you were charged, please contact us with your reference.",
    );
  if (!isGenuineShopOrder(tx))
    return apiFail("This payment doesn't match the order. Please contact us with your reference.");

  event.waitUntil(handlePaidShopOrder(tx)); // shop inbox + the buyer's receipt

  const { lines, customer } = tx.metadata!.shop!;
  const paid: PaidShopOrder = {
    reference: tx.reference,
    email: maskEmail(customer.email || tx.customer?.email || ""),
    name: customer.fullName.trim().split(/\s+/)[0] ?? "",
    total: tx.amount / 100,
    lines: lines.map((l) => ({ kind: l.kind, name: l.name, quantity: l.quantity })),
  };
  return { status: true as const, message: "", data: paid };
});
