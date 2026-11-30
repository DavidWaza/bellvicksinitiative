import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import type { ItemOffersQueryPort, ItemOffersServicePort } from "../ports/item-offers.port";

/** Query keys owned by this slice. */
const offerKeys = {
  root: ["admin", "item-offers"] as const,
  list: (filters: object) => ["admin", "item-offers", "list", filters] as const,
};

export function useItemOffersQueryAdapter(service: ItemOffersServicePort): ItemOffersQueryPort {
  return {
    useOffers: (filters) =>
      useInfiniteQuery({
        queryKey: computed(() => offerKeys.list({ ...filters.value })),
        queryFn: ({ pageParam }) => service.list(filters.value, pageParam),
        initialPageParam: null as string | null,
        getNextPageParam: (last) => last.nextBefore,
        // Photo links expire after 5 minutes: refresh before they do.
        staleTime: 60_000,
        refetchInterval: 4 * 60_000,
      }),
    useUpdate: () => {
      const client = useQueryClient();
      return useMutation({
        mutationFn: ({ id, change }) => service.update(id, change),
        onSuccess: () => client.invalidateQueries({ queryKey: offerKeys.root }),
      });
    },
    useConvert: () => {
      const client = useQueryClient();
      return useMutation({
        mutationFn: (id) => service.convert(id),
        onSuccess: () => {
          void client.invalidateQueries({ queryKey: offerKeys.root });
          void client.invalidateQueries({ queryKey: ["admin", "products"] });
        },
      });
    },
  };
}
