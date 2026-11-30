import type { Ref } from "vue";
import type { DonationStatus } from "../domain/donation-status";
import type { DonationFilters } from "../domain/donation-types";
import type { DonationsQueryPort } from "../ports/donations.port";

/** Donations: browse and filter gifts and pledges; follow up pledges; record refunds. */
export default function useDonationsApp(options: {
  deps: { queryPort: DonationsQueryPort };
  filters: Ref<DonationFilters>;
}) {
  const query = options.deps.queryPort.useDonations(options.filters);
  const move = options.deps.queryPort.useMove();
  return {
    donations: computed(() => query.data.value?.pages.flatMap((p) => p.donations) ?? []),
    isLoading: query.isLoading,
    error: query.error,
    hasMore: computed(() => Boolean(query.hasNextPage.value)),
    loadingMore: query.isFetchingNextPage,
    loadMore: () => query.fetchNextPage(),
    moving: move.isPending,
    moveTo: (reference: string, status: DonationStatus) => move.mutateAsync({ reference, status }),
  };
}
