import { dataUrlToBlob, sendFiles, type FileToSend } from "~/utils/direct-upload";
import type { CheckoutRequest } from "../../domain/cart-types";
import type { CheckoutServicePort } from "../../ports/checkout.port";

/**
 * REAL payments (not a mock): the site's own server talks to Paystack
 * (server/api/storybook/checkout.post.ts and checkout/verify.get.ts).
 *
 * Each child's photo and each book's AI cover go straight to private storage first
 * (utils/direct-upload.ts): field `photo-n` / `cover-n` for book n. The request to our server then
 * carries only the order and the upload ticket, so an order of any size fits (no more covers left
 * out of large orders).
 */
export default function useCheckoutHttpAdapter(): CheckoutServicePort {
  return {
    startPayment: async (req) => {
      const files: FileToSend[] = [];
      for (const [n, i] of req.items.entries()) {
        const photo = i.photo ? dataUrlToBlob(i.photo) : null;
        // Never send an order without a photo the customer gave us: stop and say so instead.
        if (i.photo && !photo)
          throw new Error(
            `We couldn't read ${i.child.name}'s photo. Please remove that book from your cart and add it again.`,
          );
        if (photo) files.push({ field: `photo-${n}`, blob: photo });
        const cover = i.cover ? dataUrlToBlob(i.cover) : null;
        if (cover) files.push({ field: `cover-${n}`, blob: cover });
      }
      const upload = await sendFiles("order", files);
      const body: CheckoutRequest = {
        customer: req.customer,
        items: req.items.map(({ photo: _photo, cover: _cover, ...rest }) => rest),
        upload,
      };
      return $fetch("/api/storybook/checkout", { method: "POST", body, timeout: 30_000 });
    },
    verifyPayment: (reference) =>
      $fetch("/api/storybook/checkout/verify", { query: { reference }, timeout: 30_000 }),
  };
}
