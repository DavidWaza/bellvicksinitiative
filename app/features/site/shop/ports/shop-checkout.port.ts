import type { UseMutationReturnType } from "@tanstack/vue-query";
import type { ApiResponse } from "~/shared/api-response";
import type { PaidShopOrder, ShopCheckoutRequest } from "../domain/shop-checkout";

type PaymentStarted = { reference: string; authorizationUrl: string };

export interface ShopCheckoutServicePort {
  /** Server prices the bag and opens a Paystack payment; returns its hosted page URL. */
  startPayment: (req: ShopCheckoutRequest) => Promise<ApiResponse<PaymentStarted | null>>;
  /** Server asks Paystack whether the payment with this reference succeeded. */
  verifyPayment: (reference: string) => Promise<ApiResponse<PaidShopOrder | null>>;
}

export interface ShopCheckoutMutationPort {
  useStartPaymentMutation: () => UseMutationReturnType<
    ApiResponse<PaymentStarted | null>,
    Error,
    ShopCheckoutRequest,
    unknown
  >;
  useVerifyMutation: () => UseMutationReturnType<
    ApiResponse<PaidShopOrder | null>,
    Error,
    string,
    unknown
  >;
}
