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
      // Every offer still needing someone: reviewed, collected or put on sale (counted per stage).
      db
        .from("item_donations")
        .select("status")
        .in("status", ["new", "reviewing", "accepted", "collected"])
        .limit(5000),
      count(db.from("email_outbox").select("id", head).eq("status", "failed")),
      db
        .from("orders")
        .select("reference, kind, status, customer_name, total_kobo, created_at")
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

  const canSeeOrders = !paidWeek.error;
  const stage = (st: string) =>
    offers.error ? null : (offers.data ?? []).filter((o) => o.status === st).length;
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
    itemOffers: offers.error
      ? null
      : {
          new: stage("new") ?? 0,
          reviewing: stage("reviewing") ?? 0,
          accepted: stage("accepted") ?? 0,
          collected: stage("collected") ?? 0,
        },
    failedEmails,
    recentOrders: recent.error ? [] : (recent.data ?? []),
  });
});
