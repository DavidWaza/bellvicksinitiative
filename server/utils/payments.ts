import type { DonationTransaction } from "./donation";
import type { ShopTransaction } from "./shop-order";
import type { PaystackTransaction } from "./storybook-order";

/**
 * Confirms one of our payments with Paystack and, if it really succeeded (exact amount and
 * currency), runs its handler: marks it paid once and sends the emails once. Used by the Paystack
 * webhook and the daily reconcile job (cron/daily), so a payment whose webhook and confirmation
 * page were both missed is still completed. Safe to call any number of times: every handler is
 * idempotent (conditional "pending → paid" updates and shared-store markers).
 *
 * References we issue: BVSB- storybook, BVSH- shop, BVDN- donation.
 */
export type ConfirmResult = "paid" | "not_paid" | "unknown";

export async function confirmPayment(reference: string): Promise<ConfirmResult> {
  const verify = <T>() =>
    paystackApi<{ data?: T }>(`/transaction/verify/${encodeURIComponent(reference)}`).catch(
      () => null,
    );

  if (reference.startsWith("BVSB-")) {
    const res = await verify<PaystackTransaction>();
    if (!res) return "unknown";
    if (!isGenuinePayment(res.data)) return "not_paid";
    await handlePaidOrder(res.data);
    return "paid";
  }
  if (reference.startsWith(SHOP_REF_PREFIX)) {
    const res = await verify<ShopTransaction>();
    if (!res) return "unknown";
    if (!isGenuineShopOrder(res.data)) return "not_paid";
    await handlePaidShopOrder(res.data);
    return "paid";
  }
  if (reference.startsWith(DONATION_REF_PREFIX)) {
    const res = await verify<DonationTransaction>();
    if (!res) return "unknown";
    if (!isGenuineDonation(res.data)) return "not_paid";
    await handlePaidDonation(res.data);
    return "paid";
  }
  return "unknown";
}
