import {
  DONATION_HANDLERS,
  DONATION_KIND_LABELS,
  DONATION_STATUS_LABELS,
  donationMoves,
  type DonationKind,
  type DonationStatus,
} from "../../../../app/features/admin/donations/domain/donation-status";

/** GET /api/admin/donations?status=&kind=&page=&pageSize= — gifts and pledges, newest first. */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, DONATION_HANDLERS);
  const q = getQuery(event);
  const status = String(q.status ?? "");
  const kind = String(q.kind ?? "");

  const { rows, info, error } = await runPaged((from, to) => {
    let query = staff.db
      .from("donations")
      .select(
        "reference, kind, status, amount_minor, currency, target, donor_name, donor_email, message, created_at, paid_at",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);
    if (status in DONATION_STATUS_LABELS) query = query.eq("status", status as DonationStatus);
    if (kind in DONATION_KIND_LABELS) query = query.eq("kind", kind as DonationKind);
    return query;
  }, readPaging(event));
  if (error && error.code !== "PGRST103") return apiFail("We couldn't load donations just now.");
  return adminOk({
    donations: rows.map((d) => ({ ...d, moves: donationMoves(d.status) })),
    ...info,
  });
});
