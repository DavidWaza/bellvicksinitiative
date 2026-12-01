import {
  allowedMoves,
  ORDER_READERS,
} from "../../../../app/features/admin/orders/domain/order-status";

/**
 * GET /api/admin/orders/:ref — one order with its lines, timeline, files and emails. Children's
 * photos and covers are returned as signed links that expire in 5 minutes, made AS the staff
 * member (only fulfilment, admin and owner may read them; finance sees the order without them).
 */
const LINK_SECONDS = 300;

export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, ORDER_READERS);
  const reference = String(getRouterParam(event, "ref") ?? "");
  if (!/^[A-Z0-9-]{6,60}$/i.test(reference)) return apiFail("Order not found.");

  const { data: order } = await staff.db
    .from("orders")
    .select("*")
    .eq("reference", reference)
    .maybeSingle();
  if (!order) return apiFail("Order not found.");

  const [lines, events, files, emails] = await Promise.all([
    staff.db.from("order_lines").select("*").eq("order_id", order.id).order("created_at"),
    staff.db
      .from("order_events")
      .select("type, note, at, actor_id")
      .eq("order_id", order.id)
      .order("at"),
    staff.db
      .from("order_files")
      .select("id, kind, storage_path, line_id, deleted_at")
      .eq("order_id", order.id),
    staff.db
      .from("email_outbox")
      .select("to_email, inbox, subject, status, created_at, sent_at, last_error")
      .eq("related_id", reference)
      .order("created_at"),
  ]);

  const links = await Promise.all(
    (files.data ?? [])
      .filter((f) => !f.deleted_at)
      .map(async (f) => {
        const { data } = await staff.db.storage
          .from("private-uploads")
          .createSignedUrl(f.storage_path, LINK_SECONDS);
        return data?.signedUrl
          ? { id: f.id, kind: f.kind, lineId: f.line_id, url: data.signedUrl }
          : null;
      }),
  );

  return adminOk({
    order,
    lines: lines.data ?? [],
    events: events.data ?? [],
    files: links.filter((l) => l !== null),
    emails: emails.data ?? [], // only owners/admins may read the email log; others get none
    moves: allowedMoves(order.status, staff.role),
  });
});
