import {
  ORDER_READERS,
  ORDER_STATUS_LABELS,
  type OrderKind,
  type OrderStatus,
} from "../../../../app/features/admin/orders/domain/order-status";

/**
 * GET /api/admin/orders?status=&kind=&q=&before= — newest first, 25 at a time. `before` is the
 * created_at of the last order shown (keyset paging: fast at any size). `q` searches reference,
 * name and email. Runs AS the staff member, so the database's own rules decide what they see.
 */
const PAGE = 25;

export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, ORDER_READERS);
  const q = getQuery(event);
  const status = String(q.status ?? "");
  const kind = String(q.kind ?? "");
  const search = String(q.q ?? "")
    .trim()
    .slice(0, 80);
  const before = String(q.before ?? "");

  let query = staff.db
    .from("orders")
    .select(
      "reference, kind, status, customer_name, customer_email, total_kobo, currency, created_at, paid_at",
    )
    .order("created_at", { ascending: false })
    .limit(PAGE + 1);
  if (status in ORDER_STATUS_LABELS) query = query.eq("status", status as OrderStatus);
  if (kind === "storybook" || kind === "shop") query = query.eq("kind", kind as OrderKind);
  if (before && !Number.isNaN(Date.parse(before))) query = query.lt("created_at", before);
  if (search) {
    // Only letters, digits and a few safe characters reach the filter (no PostgREST syntax).
    const term = search.replace(/[^\p{L}\p{N}@.+\- ]/gu, "");
    if (term) query = query.or(
      `reference.ilike.%${term}%,customer_name.ilike.%${term}%,customer_email.ilike.%${term}%`,
    );
  }

  const { data, error } = await query;
  if (error) return apiFail("We couldn't load orders just now.");
  const rows = data ?? [];
  return adminOk({
    orders: rows.slice(0, PAGE),
    nextBefore: rows.length > PAGE ? rows[PAGE - 1]!.created_at : null,
  });
});
