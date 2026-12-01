/**
 * GET /api/cron/daily — once a day (vercel.json, around 04:00 UTC = 05:00 in Lagos; Vercel's free
 * plan runs it some time within that hour). Needs `Authorization: Bearer <CRON_SECRET>`.
 * It is the ONE Vercel cron (the free plan allows only daily ones), so it also does the jobs that
 * an outside scheduler may run more often:
 *
 *   0. Housekeeping: release stock from checkouts unpaid for 24 h, clear unclaimed uploads, and
 *      retry failed emails (server/utils/abandoned-checkouts.ts, email-retry.ts).
 *   1. Reconcile: unpaid checkouts and gifts from the last two days are checked with Paystack. A
 *      payment whose webhook and confirmation page were both missed is completed now (marked paid,
 *      emails sent), exactly as if it had arrived normally (server/utils/payments.ts).
 *   2. Retention: personal files past their keep-until date are deleted (server/utils/retention.ts).
 *   3. Alerts: if anything needs a person (payments recovered, emails that gave up after 5 tries,
 *      an order paid after its stock sold out), ONE email goes to the contact inbox. Quiet days
 *      send nothing.
 */
export default defineEventHandler(async (event) => {
  if (!cronAuthorised(event)) {
    setResponseStatus(event, 401);
    return { ok: false };
  }
  if (!dbEnabled()) return { ok: true, skipped: "no database" };
  const db = serviceClient();

  // 0. Housekeeping. Each part is independent: one failing doesn't stop the rest.
  const housekeeping = {
    checkouts: await abandonStaleCheckouts().catch((e) => {
      // oxlint-disable-next-line no-console
      console.error("[cron daily checkouts]", e);
      return null;
    }),
    emails: await retryFailedEmails().catch((e) => {
      // oxlint-disable-next-line no-console
      console.error("[cron daily email retry]", e);
      return null;
    }),
  };

  const since = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

  // 1. Reconcile (at most 60 a day; older than 20 minutes so normal checkouts can finish first).
  const recovered: string[] = [];
  if (useRuntimeConfig(event).paystackSecretKey) {
    const [{ data: orders }, { data: gifts }] = await Promise.all([
      db
        .from("orders")
        .select("reference")
        .in("status", ["pending", "abandoned"])
        .gte("created_at", since(48))
        .lte("created_at", since(1 / 3))
        .limit(40),
      db
        .from("donations")
        .select("reference")
        .in("status", ["pending", "abandoned"])
        .gte("created_at", since(48))
        .lte("created_at", since(1 / 3))
        .limit(20),
    ]);
    for (const { reference } of [...(orders ?? []), ...(gifts ?? [])])
      if ((await confirmPayment(reference)) === "paid") recovered.push(reference);
  }

  // 2. Retention.
  const retention = await runRetention().catch((e) => {
    // oxlint-disable-next-line no-console
    console.error("[cron daily retention]", e);
    return null;
  });

  // 3. Alerts.
  const [{ data: gaveUp }, { data: short }] = await Promise.all([
    db
      .from("email_outbox")
      .select("subject, to_email, last_error")
      .eq("status", "failed")
      .gte("attempts", 5)
      // Gave up in the last 24 h: the last failure sets next_attempt_at to that time + 13.5 h
      // (email-retry.ts), so each email is reported once, however long its retries took.
      .gt("next_attempt_at", since(24 - 13.5))
      .lte("next_attempt_at", since(-13.5))
      .limit(20),
    db
      .from("order_events")
      .select("order_id, orders(reference)")
      .eq("type", "stock_short")
      .gte("at", since(24))
      .limit(20),
  ]);
  const issues: [string, string][] = [];
  if (recovered.length)
    issues.push([
      "Payments completed today",
      `${recovered.join(", ")}\nThese were paid but never confirmed (the customer closed the page and the webhook didn't arrive). They're now marked paid and their emails have been sent.`,
    ]);
  if (gaveUp?.length)
    issues.push([
      "Emails that could not be sent",
      gaveUp
        .map((m) => `• ${m.subject} → ${m.to_email}${m.last_error ? ` (${m.last_error})` : ""}`)
        .join("\n") + "\nCheck the email address and the inbox settings (admin → Settings).",
    ]);
  if (short?.length)
    issues.push([
      "Paid after the item sold out",
      short
        .map((s) => `• ${(s.orders as { reference?: string } | null)?.reference ?? s.order_id}`)
        .join("\n") + "\nCheck stock before sending these orders (admin → Orders).",
    ]);
  if (issues.length)
    await sendSiteEmail({
      inbox: "contact",
      subject: `Bellvicks website: ${issues.length} thing${issues.length === 1 ? "" : "s"} to check today`,
      title: "Daily check: something needs attention",
      fields: [...issues, ["Where", "Sign in to the admin at /admin for details."]],
    }).catch((e) => {
      // oxlint-disable-next-line no-console
      console.error("[cron daily alert]", e);
    });

  return {
    ok: true,
    housekeeping,
    recovered: recovered.length,
    retention,
    alerts: issues.length,
  };
});
