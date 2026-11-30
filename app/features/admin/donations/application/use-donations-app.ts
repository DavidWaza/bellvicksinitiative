import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import type { DonationStatus } from "../domain/donation-status";
import type { DonationFilters } from "../domain/donation-types";
import type { DonationsQueryPort } from "../ports/donations.port";

/** Donations: browse and filter gifts and pledges; follow up pledges; record refunds. */
export default function useDonationsApp(options: {
  deps: { queryPort: DonationsQueryPort };
  ask: Ref<DonationFilters & PageAsk>;
}) {
  const query = options.deps.queryPort.useDonations(options.ask);
  const move = options.deps.queryPort.useMove();
  return {
    donations: computed(() => query.data.value?.donations ?? []),
    total: computed(() => query.data.value?.total ?? 0),
    servedPage: computed(() => query.data.value?.page),
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    moving: move.isPending,
    moveTo: (reference: string, status: DonationStatus) => move.mutateAsync({ reference, status }),
  };
}
