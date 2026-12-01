/**
 * Orders still unpaid 24 hours after checkout become "abandoned" and the stock they held goes
 * back on sale (public.abandon_stale_orders). If Paystack confirms one later after all, it's still
 * marked paid and the stock is taken then (flagged on the order if it sold out meanwhile).
 * Also deletes uploads nobody claimed (private-uploads/incoming/ older than a day).
 * Run by the daily job and, more often, by GET /api/cron/abandoned-checkouts.
 */
export async function abandonStaleCheckouts(): Promise<{
  abandoned: number;
  uploadsRemoved: number;
}> {
  if (!dbEnabled()) return { abandoned: 0, uploadsRemoved: 0 };
  const uploadsRemoved = await sweepIncoming().catch((e) => {
    // oxlint-disable-next-line no-console
    console.error("[cron sweep uploads]", e);
    return -1;
  });
  const { data, error } = await serviceClient().rpc("abandon_stale_orders", { p_hours: 24 });
  if (error) throw error;
  return { abandoned: data ?? 0, uploadsRemoved };
}
