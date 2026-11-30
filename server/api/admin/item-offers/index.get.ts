import {
  OFFER_STATUS_LABELS,
  type ItemOffer,
  type OfferStatus,
} from "../../../../app/features/admin/item-offers/domain/offer-status";
import { SHOP_MANAGERS } from "../../../../app/features/admin/products/domain/product-form";

/**
 * GET /api/admin/item-offers?status=&page=&pageSize= — offers from "Donate an item", newest first,
 * each with its photos/receipt as signed links (5 minutes).
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, SHOP_MANAGERS);
  const status = String(getQuery(event).status ?? "");

  const { rows, info, error } = await runPaged((from, to) => {
    let query = staff.db
      .from("item_donations")
      .select(
        "id, reference, status, item_name, contact_name, whatsapp, email, payload, decline_reason, notes, product_id, created_at, item_donation_files(kind, storage_path)",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);
    if (status in OFFER_STATUS_LABELS) query = query.eq("status", status as OfferStatus);
    return query;
  }, readPaging(event));
  if (error && error.code !== "PGRST103") return apiFail("We couldn't load the offers just now.");

  const paths = rows.flatMap((r) => r.item_donation_files.map((f) => f.storage_path));
  const { data: signed } = paths.length
    ? await staff.db.storage.from("private-uploads").createSignedUrls(paths, 300)
    : { data: [] };
  const urlFor = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  const offers: ItemOffer[] = rows.map((r) => ({
    id: r.id,
    reference: r.reference,
    status: r.status,
    itemName: r.item_name,
    contactName: r.contact_name,
    whatsapp: r.whatsapp,
    email: r.email,
    payload: (r.payload ?? {}) as Record<string, unknown>,
    declineReason: r.decline_reason,
    notes: r.notes,
    productId: r.product_id,
    files: r.item_donation_files.map((f) => ({
      kind: f.kind as "photo" | "receipt" | "proof",
      url: urlFor.get(f.storage_path) ?? null,
      isPdf: f.storage_path.endsWith(".pdf"),
    })),
    createdAt: r.created_at,
  }));
  return adminOk({ offers, ...info });
});
