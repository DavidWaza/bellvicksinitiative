import type { Ref } from "vue";
import { useItemOffersQueryAdapter } from "../adapters/item-offers-query-adapter";
import useItemOffersApp from "../application/use-item-offers-app";
import type { OfferFilters } from "../domain/offer-status";
import useItemOffersHttpAdapter from "../infrastructure/services/item-offers-http-adapter";

/** Composition root for the admin's item offers. */
export default function useAdminItemOffers(filters: Ref<OfferFilters>) {
  return useItemOffersApp({
    deps: { queryPort: useItemOffersQueryAdapter(useItemOffersHttpAdapter()) },
    filters,
  });
}
