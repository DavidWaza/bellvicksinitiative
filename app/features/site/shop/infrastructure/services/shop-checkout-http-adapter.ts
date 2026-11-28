import type { ShopCheckoutServicePort } from "../../ports/shop-checkout.port";

/**
 * REAL payments (not a mock): our server talks to Paystack
 * (server/api/shop/checkout.post.ts and verify.get.ts).
 */
export default function useShopCheckoutHttpAdapter(): ShopCheckoutServicePort {
  return {
    startPayment: (body) => $fetch("/api/shop/checkout", { method: "POST", body, timeout: 30_000 }),
    verifyPayment: (reference) =>
      $fetch("/api/shop/verify", { query: { reference }, timeout: 30_000 }),
  };
}
