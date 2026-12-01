import type { ApiResponse } from "~/shared/api-response";
import { postForm } from "~/shared/form-post";
import { okResponse } from "~/shared/response-helpers";
import type { SiteContent } from "~/shared/site-content";
import type { DonateServicePort } from "../../ports/donate.port";

/**
 * REAL payments for naira gifts: the site's own server talks to Paystack
 * (server/api/donate/checkout.post.ts and verify.get.ts). Pledges are emailed to the donations
 * inbox (server/api/forms). The causes come from GET /api/public/content.
 */
export default function useDonateServiceHttpAdapter(): DonateServicePort {
  return {
    getCauses: async () => {
      const res = await $fetch<ApiResponse<SiteContent>>("/api/public/content", {
        timeout: 20_000,
      });
      if (!res?.status) return { status: false, data: [], message: res?.message ?? "" };
      return okResponse(res.data.causes.map((c) => ({ value: c.slug, label: c.title })));
    },
    pledge: (input) => postForm("/api/forms/pledge", input),
    startPayment: (input) =>
      $fetch("/api/donate/checkout", { method: "POST", body: input, timeout: 30_000 }),
    verifyPayment: (reference) =>
      $fetch("/api/donate/verify", { query: { reference }, timeout: 30_000 }),
  };
}
