import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import { useItemOffersQueryAdapter } from "../adapters/item-offers-query-adapter";
import useItemOffersApp from "../application/use-item-offers-app";
import type { OfferFilters } from "../domain/offer-status";
import useItemOffersHttpAdapter from "../infrastructure/services/item-offers-http-adapter";

/** Composition root for the admin's item offers. */
export default function useAdminItemOffers(ask: Ref<OfferFilters & PageAsk>) {
  return useItemOffersApp({
    deps: { queryPort: useItemOffersQueryAdapter(useItemOffersHttpAdapter()) },
    ask,
  });
}
