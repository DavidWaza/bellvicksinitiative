import {
  DONATION_HANDLERS,
  DONATION_STATUS_LABELS,
  donationMoves,
  type DonationStatus,
} from "../../../../app/features/admin/donations/domain/donation-status";

/**
 * PATCH /api/admin/donations/:ref {status} — pledge follow-up (followed up, received, lapsed) and
 * recording a refund made in the Paystack dashboard. Only allowed moves; one click wins.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, DONATION_HANDLERS);
  const reference = String(getRouterParam(event, "ref") ?? "");
  const body = await readBody<{ status?: string }>(event).catch(() => null);
  const to = String(body?.status ?? "") as DonationStatus;
  if (!(to in DONATION_STATUS_LABELS)) return apiFail("Choose a valid status.");

  const { data: donation } = await staff.db
    .from("donations")
    .select("id, status")
    .eq("reference", reference)
    .maybeSingle();
  if (!donation) return apiFail("Donation not found.");
  if (!donationMoves(donation.status).includes(to))
    return apiFail(
      `A donation that's "${DONATION_STATUS_LABELS[donation.status]}" can't be marked "${DONATION_STATUS_LABELS[to]}".`,
    );

  const { data: changed, error } = await staff.db
    .from("donations")
    .update({ status: to })
    .eq("id", donation.id)
    .eq("status", donation.status)
    .select("id");
  if (error) return apiFail("We couldn't update the donation just now.");
  if (!changed?.length) return apiFail("Someone else just changed this donation. Please reload.");
  await audit(
    event,
    staff,
    "donation.status",
    "donations",
    reference,
    { status: donation.status },
    { status: to },
  );
  return adminOk({ reference, status: to, moves: donationMoves(to) });
});
