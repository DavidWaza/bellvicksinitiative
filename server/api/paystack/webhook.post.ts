import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * POST /api/paystack/webhook — Paystack calls this the moment a payment succeeds, even if the
 * customer closes the tab before returning to the site. Set it in the Paystack dashboard:
 * Settings → API Keys & Webhooks → Webhook URL: https://bellvicksinitiative.org/api/paystack/webhook
 *
 * Every request is checked against Paystack's signature (HMAC-SHA512 of the raw body with the
 * secret key), and the payment is re-verified with Paystack before any email is sent. Handles
 * storybook orders (BVSB-), Donate-page gifts (BVDN-) and Giving Shop orders (BVSH-).
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event);
  if (!config.paystackSecretKey) return { ok: false };

  const raw = (await readRawBody(event, "utf8")) ?? "";
  const signature = getHeader(event, "x-paystack-signature") ?? "";
  const expected = createHmac("sha512", config.paystackSecretKey).update(raw).digest("hex");
  const valid =
    signature.length === expected.length &&
    timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  if (!valid) {
    setResponseStatus(event, 401);
    return { ok: false };
  }

  let body: { event?: string; data?: { reference?: string } };
  try {
    body = JSON.parse(raw);
  } catch {
    return { ok: true };
  }

  const reference = body.data?.reference ?? "";
  // Every signed event is recorded once (payment_events: audit + repeat detection), in the
  // background so Paystack still gets its quick 200.
  if (reference) event.waitUntil(recordPaymentEvent(body.event ?? "unknown", reference, body));
  // Successful charges for our own references (storybook BVSB-, shop BVSH-, donation BVDN-):
  // confirmed with Paystack, then marked paid and emailed once (server/utils/payments.ts). Later
  // monthly charges carry Paystack's own references and are left to the Paystack dashboard.
  if (body.event === "charge.success" && /^(BVSB|BVSH|BVDN)-/.test(reference))
    event.waitUntil(
      confirmPayment(reference)
        .then(() => undefined)
        .catch(() => undefined),
    );
  return { ok: true }; // always 200 quickly, so Paystack doesn't keep retrying
});
