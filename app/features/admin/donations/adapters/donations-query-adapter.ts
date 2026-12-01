import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import type { DonationsQueryPort, DonationsServicePort } from "../ports/donations.port";

/** Query keys owned by this slice. */
const donationKeys = {
  root: ["admin", "donations"] as const,
  list: (filters: object) => ["admin", "donations", "list", filters] as const,
};

export function useDonationsQueryAdapter(service: DonationsServicePort): DonationsQueryPort {
  return {
    useDonations: (ask) =>
      useQuery({
        queryKey: computed(() => donationKeys.list({ ...ask.value })),
        queryFn: () => service.list(ask.value),
        placeholderData: keepPreviousData,
        ...ADMIN_LIVE, // utils/admin-live.ts
      }),
    useMove: () => {
      const client = useQueryClient();
      return useMutation({
        mutationFn: ({ reference, status }) => service.move(reference, status),
        onSuccess: () => client.invalidateQueries({ queryKey: donationKeys.root }),
      });
    },
  };
}
