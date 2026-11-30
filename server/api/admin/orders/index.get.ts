import {
  ORDER_READERS,
  ORDER_STATUS_LABELS,
  type OrderKind,
  type OrderStatus,
} from "../../../../app/features/admin/orders/domain/order-status";

/**
 * GET /api/admin/orders?status=&kind=&q=&page=&pageSize= — newest first, one page at a time with
 * the total. `q` searches reference, name and email. Runs AS the staff member, so the database's
 * own rules decide what they see.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, ORDER_READERS);
  const q = getQuery(event);
  const status = String(q.status ?? "");
  const kind = String(q.kind ?? "");
  // Only letters, digits and a few safe characters reach the filter (no PostgREST syntax).
  const term = String(q.q ?? "")
    .trim()
    .slice(0, 80)
    .replace(/[^\p{L}\p{N}@.+\- ]/gu, "");

  const { rows, info, error } = await runPaged((from, to) => {
    let query = staff.db
      .from("orders")
      .select(
        "reference, kind, status, customer_name, customer_email, total_kobo, currency, created_at, paid_at",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);
    if (status in ORDER_STATUS_LABELS) query = query.eq("status", status as OrderStatus);
    if (kind === "storybook" || kind === "shop") query = query.eq("kind", kind as OrderKind);
    if (term)
      query = query.or(
        `reference.ilike.%${term}%,customer_name.ilike.%${term}%,customer_email.ilike.%${term}%`,
      );
    return query;
  }, readPaging(event));
  if (error && error.code !== "PGRST103") return apiFail("We couldn't load orders just now.");
  return adminOk({ orders: rows, ...info });
});
