import type { UseMutationReturnType, UseQueryReturnType } from "@tanstack/vue-query";
import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import type { OfferChange, OfferFilters, OfferPage } from "../domain/offer-status";

export interface ItemOffersServicePort {
  list: (ask: OfferFilters & PageAsk) => Promise<OfferPage>;
  update: (id: string, change: OfferChange) => Promise<{ id: string }>;
  /** Makes a draft product from an accepted offer. */
  convert: (id: string) => Promise<{ productId: string; photos: number }>;
}

export interface ItemOffersQueryPort {
  useOffers: (ask: Ref<OfferFilters & PageAsk>) => UseQueryReturnType<OfferPage, Error>;
  useUpdate: () => UseMutationReturnType<
    { id: string },
    Error,
    { id: string; change: OfferChange },
    unknown
  >;
  useConvert: () => UseMutationReturnType<
    { productId: string; photos: number },
    Error,
    string,
    unknown
  >;
}
