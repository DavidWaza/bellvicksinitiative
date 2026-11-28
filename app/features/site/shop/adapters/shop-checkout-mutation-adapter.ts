import { useMutation } from "@tanstack/vue-query";
import type {
  ShopCheckoutMutationPort,
  ShopCheckoutServicePort,
} from "../ports/shop-checkout.port";

export function useShopCheckoutMutationAdapter(
  service: ShopCheckoutServicePort,
): ShopCheckoutMutationPort {
  return {
    useStartPaymentMutation: () => useMutation({ mutationFn: (req) => service.startPayment(req) }),
    useVerifyMutation: () => useMutation({ mutationFn: (ref) => service.verifyPayment(ref) }),
  };
}
