import type { OfferPage } from "../../domain/offer-status";
import type { ItemOffersServicePort } from "../../ports/item-offers.port";

/** REAL: our server's /api/admin/item-offers (as the signed-in staff member). */
export default function useItemOffersHttpAdapter(): ItemOffersServicePort {
  const url = (id: string) => `/api/admin/item-offers/${encodeURIComponent(id)}`;
  return {
    list: (f, before) =>
      adminFetch<OfferPage>("/api/admin/item-offers", {
        query: { status: f.status || undefined, before: before ?? undefined },
      }),
    update: (id, change) => adminFetch(url(id), { method: "PATCH", body: change }),
    convert: (id) => adminFetch(`${url(id)}/convert`, { method: "POST", timeout: 90_000 }),
  };
}
