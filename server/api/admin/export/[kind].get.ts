import { exportFor } from "../../../../app/features/admin/data/domain/exports";

/**
 * GET /api/admin/export/:kind — a CSV copy of one kind of record (app/features/admin/data:
 * orders, donations, forms, applications, item-offers, newsletter), newest first, up to 20,000
 * rows. Only the roles listed for it; read AS the staff member, so the database's rules apply
 * too. Every download is in the activity log.
 */
export default defineEventHandler(async (event) => {
  const kind = String(getRouterParam(event, "kind") ?? "");
  const def = exportFor(kind);
  if (!def) {
    setResponseStatus(event, 404);
    return "Not found";
  }
  const staff = await requireStaff(event, [...def.roles]);
  const db = staff.db;
  const naira = (kobo: number | null) => (kobo === null ? "" : (kobo / 100).toFixed(2));
  let headers: string[] = [];
  let rows: unknown[][] = [];

  if (kind === "orders") {
    const data = await readAll((from, to) =>
      db
        .from("orders")
        .select(
          "reference, kind, status, customer_name, customer_email, customer_phone, delivery, subtotal_kobo, delivery_kobo, total_kobo, paid_at, created_at, order_lines(title, quantity)",
        )
        .order("created_at", { ascending: false })
        .range(from, to),
    );
    headers = [
      "Reference",
      "Store",
      "Status",
      "Customer",
      "Email",
      "Phone",
      "Deliver to",
      "Items",
      "Subtotal (NGN)",
      "Delivery (NGN)",
      "Total (NGN)",
      "Paid at",
      "Placed at",
    ];
    rows = data.map((o) => [
      o.reference,
      o.kind,
      o.status,
      o.customer_name,
      o.customer_email,
      o.customer_phone,
      Object.values((o.delivery ?? {}) as Record<string, unknown>)
        .filter((v) => typeof v === "string" && v)
        .join(", "),
      o.order_lines.map((l) => `${l.quantity}× ${l.title}`).join("; "),
      naira(o.subtotal_kobo),
      naira(o.delivery_kobo),
      naira(o.total_kobo),
      o.paid_at ?? "",
      o.created_at,
    ]);
  } else if (kind === "donations") {
    const data = await readAll((from, to) =>
      db
        .from("donations")
        .select(
          "reference, kind, status, amount_minor, currency, target, donor_name, donor_email, message, paid_at, created_at",
        )
        .order("created_at", { ascending: false })
        .range(from, to),
    );
    headers = [
      "Reference",
      "Kind",
      "Status",
      "Amount",
      "Currency",
      "For",
      "Donor",
      "Email",
      "Message",
      "Paid at",
      "Made at",
    ];
    rows = data.map((d) => [
      d.reference,
      d.kind,
      d.status,
      (d.amount_minor / 100).toFixed(2),
      d.currency,
      d.target,
      d.donor_name,
      d.donor_email,
      d.message,
      d.paid_at ?? "",
      d.created_at,
    ]);
  } else if (kind === "forms") {
    const data = await readAll((from, to) =>
      db
        .from("form_submissions")
        .select("form, status, name, email, payload, notes, created_at")
        .order("created_at", { ascending: false })
        .range(from, to),
    );
    headers = ["Form", "Status", "Name", "Email", "Details", "Team notes", "Sent at"];
    rows = data.map((f) => [f.form, f.status, f.name, f.email, f.payload, f.notes, f.created_at]);
  } else if (kind === "applications") {
    const data = await readAll((from, to) =>
      db
        .from("sponsorship_applications")
        .select("reference, form, status, payload, official, created_at")
        .order("created_at", { ascending: false })
        .range(from, to),
    );
    headers = ["Reference", "Form", "Status", "Application", "For official use", "Sent at"];
    rows = data.map((a) => [a.reference, a.form, a.status, a.payload, a.official, a.created_at]);
  } else if (kind === "item-offers") {
    const data = await readAll((from, to) =>
      db
        .from("item_donations")
        .select(
          "reference, status, item_name, contact_name, whatsapp, email, payload, decline_reason, notes, created_at",
        )
        .order("created_at", { ascending: false })
        .range(from, to),
    );
    headers = [
      "Reference",
      "Status",
      "Item",
      "Contact",
      "WhatsApp",
      "Email",
      "Details",
      "Decline reason",
      "Team notes",
      "Offered at",
    ];
    rows = data.map((o) => [
      o.reference,
      o.status,
      o.item_name,
      o.contact_name,
      o.whatsapp,
      o.email,
      o.payload,
      o.decline_reason,
      o.notes,
      o.created_at,
    ]);
  } else {
    const data = await readAll((from, to) =>
      db
        .from("newsletter_subscribers")
        .select("email, status, source, consented_at")
        .order("consented_at", { ascending: false })
        .range(from, to),
    );
    headers = ["Email", "Status", "Source", "Signed up at"];
    rows = data.map((n) => [n.email, n.status, n.source, n.consented_at]);
  }

  await audit(event, staff, "export", kind, String(rows.length), null, { rows: rows.length });
  const day = new Date().toISOString().slice(0, 10);
  setHeader(event, "Content-Type", "text/csv; charset=utf-8");
  setHeader(event, "Content-Disposition", `attachment; filename="bellvicks-${kind}-${day}.csv"`);
  setHeader(event, "Cache-Control", "no-store");
  return toCsv(headers, rows);
});
