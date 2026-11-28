import { unwrapApiResponse } from "~/shared/api-envelope";
import type { PaidShopOrder, ShopCheckoutRequest } from "../domain/shop-checkout";
import type { ShopCheckoutMutationPort } from "../ports/shop-checkout.port";

/** Giving Shop checkout: open a Paystack payment, and confirm it afterwards. */
export default function useShopCheckoutApp(options: {
  deps: { mutationPort: ShopCheckoutMutationPort };
}) {
  const start = options.deps.mutationPort.useStartPaymentMutation();
  const verify = options.deps.mutationPort.useVerifyMutation();

  /** Returns Paystack's payment page URL. Throws with a readable message on failure. */
  async function startPayment(req: ShopCheckoutRequest): Promise<string> {
    const res = await start.mutateAsync(req);
    const url = unwrapApiResponse(res, "We couldn't start the payment. Please try again.").data
      ?.authorizationUrl;
    if (!url) throw new Error("We couldn't start the payment. Please try again.");
    return url;
  }

  async function confirmPayment(reference: string): Promise<PaidShopOrder> {
    const res = await verify.mutateAsync(reference);
    const data = unwrapApiResponse(res, "We couldn't confirm the payment.").data;
    if (!data) throw new Error("We couldn't confirm the payment.");
    return data;
  }

  return { startPayment, confirmPayment, isStarting: computed(() => start.isPending.value) };
}
