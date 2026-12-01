import {
  OFFER_STATUS_LABELS,
  offerMoves,
  type OfferChange,
  type OfferStatus,
} from "../../../../app/features/admin/item-offers/domain/offer-status";
import { SHOP_MANAGERS } from "../../../../app/features/admin/products/domain/product-form";

/**
 * PATCH /api/admin/item-offers/:id {status?, notes?, declineReason?} — moves an offer on (allowed
 * moves only; declining needs a reason) and/or saves team notes.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  const id = routeId(getRouterParam(event, "id"));
  const { data: before } = id
    ? await staff.db
        .from("item_donations")
        .select("status, notes, decline_reason")
        .eq("id", id)
        .maybeSingle()
    : { data: null };
  if (!before) return apiFail("Offer not found.");
  const body = await readBody<OfferChange>(event).catch(() => null);

  const change: { status?: OfferStatus; notes?: string; decline_reason?: string } = {};
  if (body?.status !== undefined) {
    const to = String(body.status) as OfferStatus;
    if (!(to in OFFER_STATUS_LABELS) || !offerMoves(before.status).includes(to))
      return apiFail(
        `An offer that's "${OFFER_STATUS_LABELS[before.status]}" can't be moved there.`,
      );
    if (to === "declined") {
      const reason = String(body.declineReason ?? "")
        .trim()
        .slice(0, 500);
      if (!reason) return apiFail("Say why it's declined (for the team's records).");
      change.decline_reason = reason;
    }
    change.status = to;
  }
  if (body?.notes !== undefined) change.notes = String(body.notes).slice(0, 2000);
  if (!Object.keys(change).length) return apiFail("Nothing to change.");

  // Conditional on the status we read, so two people can't make clashing moves.
  const { data, error } = await staff.db
    .from("item_donations")
    .update(change)
    .eq("id", id)
    .eq("status", before.status)
    .select("id");
  if (error) return apiFail("We couldn't save that just now.");
  if (!data.length) return apiFail("Someone else just changed this offer. Please reload.");
  await audit(event, staff, "item_offer.update", "item_donations", id, before, change);
  return adminOk({ id, ...change });
});
