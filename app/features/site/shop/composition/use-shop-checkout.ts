import { useShopCheckoutMutationAdapter } from "../adapters/shop-checkout-mutation-adapter";
import useShopCheckoutApp from "../application/use-shop-checkout-app";
import type { ShopSettings } from "../domain/shop-checkout";
import useShopCheckoutHttpAdapter from "../infrastructure/services/shop-checkout-http-adapter";

/** Composition root for Giving Shop checkout (our server talks to Paystack). */
export default function useShopCheckout() {
  return useShopCheckoutApp({
    deps: { mutationPort: useShopCheckoutMutationAdapter(useShopCheckoutHttpAdapter()) },
  });
}

/** The shop's switches, as the browser sees them (same rules as server/utils/shop-order.ts). */
export function useShopSettings(): ShopSettings {
  const pub = useRuntimeConfig().public;
  const fee = pub.shopDeliveryNgn as unknown;
  const live = pub.shopProductsLive as unknown;
  return {
    productsLive: live === true || live === "1" || live === 1,
    deliveryNgn:
      fee === "" || fee === null || fee === undefined || Number.isNaN(Number(fee)) ? -1 : Number(fee),
  };
}
