/**
 * GET /api/cron/abandoned-checkouts — hourly (vercel.json). Orders still unpaid 24 hours after
 * checkout become "abandoned" and the stock they held goes back on sale
 * (public.abandon_stale_orders). If Paystack confirms one later after all, it's still marked paid
 * and the stock is taken then (flagged on the order if it sold out meanwhile).
 */
export default defineEventHandler(async (event) => {
  if (!cronAuthorised(event)) {
    setResponseStatus(event, 401);
    return { ok: false };
  }
  if (!dbEnabled()) return { ok: true, abandoned: 0 };
  const { data, error } = await serviceClient().rpc("abandon_stale_orders", { p_hours: 24 });
  if (error) {
    // oxlint-disable-next-line no-console
    console.error("[cron abandoned-checkouts]", error);
    setResponseStatus(event, 500);
    return { ok: false };
  }
  return { ok: true, abandoned: data ?? 0 };
});
