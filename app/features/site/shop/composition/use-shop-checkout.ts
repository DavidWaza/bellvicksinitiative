import { useShopCheckoutMutationAdapter } from "../adapters/shop-checkout-mutation-adapter";
import useShopCheckoutApp from "../application/use-shop-checkout-app";
import useShopCheckoutHttpAdapter from "../infrastructure/services/shop-checkout-http-adapter";

/** Composition root for Giving Shop checkout (our server talks to Paystack). */
export default function useShopCheckout() {
  return useShopCheckoutApp({
    deps: { mutationPort: useShopCheckoutMutationAdapter(useShopCheckoutHttpAdapter()) },
  });
}
