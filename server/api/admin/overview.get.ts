/**
 * GET /api/admin/overview — the dashboard's numbers. Every query runs AS the staff member, so a
 * section they may not see simply comes back empty (null), never someone else's data.
 */
const DAY = 24 * 60 * 60 * 1000;

export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event);
  const db = staff.db;
  const weekAgo = new Date(Date.now() - 7 * DAY).toISOString();
  const count = async (q: PromiseLike<{ count: number | null; error: unknown }>) => {
    const { count: n, error } = await q;
    return error ? null : (n ?? 0);
  };
  const head = { count: "exact" as const, head: true };

  const [paidWeek, toMake, pendingOrders, newForms, pledges, offers, failedEmails, recent] =
    await Promise.all([
      db
        .from("orders")
        .select("total_kobo")
        .in("status", ["paid", "in_production", "shipped", "delivered", "given"])
        .gte("paid_at", weekAgo),
      count(db.from("orders").select("id", head).eq("status", "paid").eq("kind", "storybook")),
      count(db.from("orders").select("id", head).eq("status", "pending")),
      count(db.from("form_submissions").select("id", head).eq("status", "new")),
      count(db.from("donations").select("id", head).eq("status", "pledged")),
      count(db.from("item_donations").select("id", head).eq("status", "new")),
      count(db.from("email_outbox").select("id", head).eq("status", "failed")),
      db
        .from("orders")
        .select("reference, kind, status, customer_name, total_kobo, created_at")
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

  const canSeeOrders = !paidWeek.error;
  return adminOk({
    role: staff.role,
    name: staff.name,
    ordersThisWeek: canSeeOrders ? (paidWeek.data ?? []).length : null,
    revenueThisWeekKobo: canSeeOrders
      ? (paidWeek.data ?? []).reduce((n, o) => n + Number(o.total_kobo), 0)
      : null,
    storybooksToMake: toMake,
    awaitingPayment: pendingOrders,
    newForms,
    pledgesToFollowUp: pledges,
    itemOffersToReview: offers,
    failedEmails,
    recentOrders: recent.error ? [] : (recent.data ?? []),
  });
});
