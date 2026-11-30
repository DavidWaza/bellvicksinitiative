import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import type { DonationsQueryPort, DonationsServicePort } from "../ports/donations.port";

/** Query keys owned by this slice. */
const donationKeys = {
  root: ["admin", "donations"] as const,
  list: (filters: object) => ["admin", "donations", "list", filters] as const,
};

export function useDonationsQueryAdapter(service: DonationsServicePort): DonationsQueryPort {
  return {
    useDonations: (filters) =>
      useInfiniteQuery({
        queryKey: computed(() => donationKeys.list({ ...filters.value })),
        queryFn: ({ pageParam }) => service.list(filters.value, pageParam),
        initialPageParam: null as string | null,
        getNextPageParam: (last) => last.nextBefore,
        staleTime: 30_000,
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
