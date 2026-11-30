import type { Ref } from "vue";
import type { OfferFilters, OfferStatus } from "../domain/offer-status";
import type { ItemOffersQueryPort } from "../ports/item-offers.port";

/** Item offers: review, move on, decline with a reason, keep notes, turn into a product. */
export default function useItemOffersApp(options: {
  deps: { queryPort: ItemOffersQueryPort };
  filters: Ref<OfferFilters>;
}) {
  const query = options.deps.queryPort.useOffers(options.filters);
  const update = options.deps.queryPort.useUpdate();
  const convert = options.deps.queryPort.useConvert();
  return {
    offers: computed(() => query.data.value?.pages.flatMap((p) => p.offers) ?? []),
    isLoading: query.isLoading,
    error: query.error,
    hasMore: computed(() => Boolean(query.hasNextPage.value)),
    loadingMore: query.isFetchingNextPage,
    loadMore: () => query.fetchNextPage(),
    busy: computed(() => update.isPending.value || convert.isPending.value),
    moveTo: (id: string, status: OfferStatus, declineReason?: string) =>
      update.mutateAsync({ id, change: { status, declineReason } }),
    saveNotes: (id: string, notes: string) => update.mutateAsync({ id, change: { notes } }),
    makeProduct: (id: string) => convert.mutateAsync(id),
  };
}
