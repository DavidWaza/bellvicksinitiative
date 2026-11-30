import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import type { OfferFilters, OfferStatus } from "../domain/offer-status";
import type { ItemOffersQueryPort } from "../ports/item-offers.port";

/** Item offers: review, move on, decline with a reason, keep notes, turn into a product. */
export default function useItemOffersApp(options: {
  deps: { queryPort: ItemOffersQueryPort };
  ask: Ref<OfferFilters & PageAsk>;
}) {
  const query = options.deps.queryPort.useOffers(options.ask);
  const update = options.deps.queryPort.useUpdate();
  const convert = options.deps.queryPort.useConvert();
  return {
    offers: computed(() => query.data.value?.offers ?? []),
    total: computed(() => query.data.value?.total ?? 0),
    servedPage: computed(() => query.data.value?.page),
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    busy: computed(() => update.isPending.value || convert.isPending.value),
    moveTo: (id: string, status: OfferStatus, declineReason?: string) =>
      update.mutateAsync({ id, change: { status, declineReason } }),
    saveNotes: (id: string, notes: string) => update.mutateAsync({ id, change: { notes } }),
    makeProduct: (id: string) => convert.mutateAsync(id),
  };
}
