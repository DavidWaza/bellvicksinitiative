import {
  allowedMoves,
  ORDER_READERS,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "../../../../app/features/admin/orders/domain/order-status";

/**
 * PATCH /api/admin/orders/:ref {status, note} — moves an order on (in production, shipped,
 * delivered, given, cancelled; finance records refunds made in the Paystack dashboard).
 * The move must be allowed for this role FROM the order's current status (shared rules in
 * order-status.ts), and the update only applies if nobody changed the order meanwhile.
 * Adds a timeline entry and an audit-log entry, both as the staff member.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, ORDER_READERS);
  const reference = String(getRouterParam(event, "ref") ?? "");
  const body = await readBody<{ status?: string; note?: string }>(event).catch(() => null);
  const to = String(body?.status ?? "") as OrderStatus;
  const note = String(body?.note ?? "")
    .trim()
    .slice(0, 500);
  if (!(to in ORDER_STATUS_LABELS)) return apiFail("Choose a valid status.");

  const { data: order } = await staff.db
    .from("orders")
    .select("id, status")
    .eq("reference", reference)
    .maybeSingle();
  if (!order) return apiFail("Order not found.");
  if (!allowedMoves(order.status, staff.role).includes(to))
    return apiFail(
      `An order that's "${ORDER_STATUS_LABELS[order.status]}" can't be marked "${ORDER_STATUS_LABELS[to]}" by your role.`,
    );

  // Only if it's still in the status we checked (two people clicking at once: one wins).
  const { data: changed, error } = await staff.db
    .from("orders")
    .update({ status: to })
    .eq("id", order.id)
    .eq("status", order.status)
    .select("id");
  if (error) return apiFail("We couldn't update the order just now.");
  if (!changed?.length) return apiFail("Someone else just changed this order. Please reload it.");

  await staff.db.from("order_events").insert({
    order_id: order.id,
    type: to,
    note: note || `Marked "${ORDER_STATUS_LABELS[to]}"`,
    actor_id: staff.userId,
  });
  // A cancelled unpaid shop order gives its reserved stock back (service role: stock functions).
  if (to === "cancelled" && (order.status === "pending" || order.status === "abandoned"))
    await serviceClient().rpc("release_order_stock", { p_order: order.id });
  await audit(
    event,
    staff,
    "order.status",
    "orders",
    reference,
    { status: order.status },
    { status: to, note },
  );

  return adminOk({ reference, status: to });
});
