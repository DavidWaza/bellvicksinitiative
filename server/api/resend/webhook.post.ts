import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * POST /api/resend/webhook — Resend tells us what happened to each email (delivered, bounced,
 * delayed), so the admin shows it per order and form. Set it in Resend → Webhooks:
 *   https://<domain>/api/resend/webhook   events: email.delivered, email.bounced,
 *   email.delivery_delayed, email.complained
 * and put the signing secret (whsec_…) in NUXT_RESEND_WEBHOOK_SECRET.
 *
 * Signed with Svix: HMAC-SHA256 over "<svix-id>.<svix-timestamp>.<raw body>" using the base64
 * secret after "whsec_". Refused when the signature doesn't match or is over 5 minutes old.
 */
const STATUS: Record<string, string> = {
  "email.delivered": "delivered",
  "email.bounced": "bounced",
  "email.delivery_delayed": "delayed",
  "email.complained": "bounced",
};

function verify(secret: string, id: string, timestamp: string, body: string, header: string) {
  if (!secret.startsWith("whsec_") || !id || !timestamp || !header) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const key = Buffer.from(secret.slice(6), "base64");
  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64");
  // The header can hold several "v1,<signature>" entries (key rotation).
  return header.split(" ").some((part) => {
    const sig = part.split(",")[1] ?? "";
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  });
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event);
  const raw = (await readRawBody(event, "utf8")) ?? "";
  const ok = verify(
    String(config.resendWebhookSecret || ""),
    getHeader(event, "svix-id") ?? "",
    getHeader(event, "svix-timestamp") ?? "",
    raw,
    getHeader(event, "svix-signature") ?? "",
  );
  if (!ok) {
    setResponseStatus(event, 401);
    return { ok: false };
  }

  let body: { type?: string; data?: { email_id?: string } };
  try {
    body = JSON.parse(raw);
  } catch {
    return { ok: true };
  }
  const status = STATUS[body.type ?? ""];
  const resendId = body.data?.email_id;
  if (status && resendId && dbEnabled())
    event.waitUntil(
      updateRecord("email_outbox", { resend_id: resendId }, { status }).then(() => undefined),
    );
  return { ok: true };
});
