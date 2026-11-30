import {
  DONATION_HANDLERS,
  DONATION_KIND_LABELS,
  DONATION_STATUS_LABELS,
  donationMoves,
  type DonationKind,
  type DonationStatus,
} from "../../../../app/features/admin/donations/domain/donation-status";

/** GET /api/admin/donations?status=&kind=&before= — gifts and pledges, newest first, 25 a page. */
const PAGE = 25;

export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, DONATION_HANDLERS);
  const q = getQuery(event);
  const status = String(q.status ?? "");
  const kind = String(q.kind ?? "");
  const before = String(q.before ?? "");

  let query = staff.db
    .from("donations")
    .select(
      "reference, kind, status, amount_minor, currency, target, donor_name, donor_email, message, created_at, paid_at",
    )
    .order("created_at", { ascending: false })
    .limit(PAGE + 1);
  if (status in DONATION_STATUS_LABELS) query = query.eq("status", status as DonationStatus);
  if (kind in DONATION_KIND_LABELS) query = query.eq("kind", kind as DonationKind);
  if (before && !Number.isNaN(Date.parse(before))) query = query.lt("created_at", before);

  const { data, error } = await query;
  if (error) return apiFail("We couldn't load donations just now.");
  const rows = (data ?? []).map((d) => ({ ...d, moves: donationMoves(d.status) }));
  return adminOk({
    donations: rows.slice(0, PAGE),
    nextBefore: rows.length > PAGE ? rows[PAGE - 1]!.created_at : null,
  });
});
