import { downscaleToJpeg } from "~/utils/downscale-image";
import { MAX_ORDER_COVER_CHARS, type CheckoutRequest } from "../../domain/cart-types";
import type { CheckoutServicePort } from "../../ports/checkout.port";

/**
 * A book's AI cover, shrunk for the order email (~800px JPEG, roughly 80–150 KB). Covers are kept
 * in the cart at full size; sending them as-is could pass Vercel's 4.5 MB request limit.
 * Anything that can't be read or is still too big is left out (the email then says so).
 */
async function coverForOrder(cover?: string): Promise<string | undefined> {
  if (!cover?.startsWith("data:image/")) return undefined;
  try {
    const small = await downscaleToJpeg(await (await fetch(cover)).blob(), 800, 0.8);
    return small && small.length <= MAX_ORDER_COVER_CHARS ? small : undefined;
  } catch {
    return undefined;
  }
}

/**
 * REAL payments (not a mock): the site's own server talks to Paystack
 * (server/api/storybook/checkout.post.ts and checkout/verify.get.ts). Needs the Node server;
 * a static-only upload can show the cart but can't take payment.
 */
/**
 * Photos + covers must stay well under Vercel's 4.5 MB request limit. Photos come first (the
 * printer needs them); covers fill what's left, and any that don't fit are marked `coverOmitted`
 * so the order email says to ask the customer, instead of failing the whole payment.
 */
const PAYLOAD_BUDGET_CHARS = 3_400_000;

export default function useCheckoutHttpAdapter(): CheckoutServicePort {
  return {
    startPayment: async (req) => {
      const shrunk = await Promise.all(req.items.map((i) => coverForOrder(i.cover)));
      let used = req.items.reduce((n, i) => n + (i.photo?.length ?? 0), 0);
      const body: CheckoutRequest = {
        ...req,
        items: req.items.map((i, n) => {
          const cover = shrunk[n];
          if (!cover) return { ...i, cover: undefined };
          if (used + cover.length > PAYLOAD_BUDGET_CHARS)
            return { ...i, cover: undefined, coverOmitted: true };
          used += cover.length;
          return { ...i, cover };
        }),
      };
      return $fetch("/api/storybook/checkout", { method: "POST", body, timeout: 30_000 });
    },
    verifyPayment: (reference) =>
      $fetch("/api/storybook/checkout/verify", { query: { reference }, timeout: 30_000 }),
  };
}
