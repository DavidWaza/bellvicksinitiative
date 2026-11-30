import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import type { GiftItemsQueryPort, GiftItemsServicePort } from "../ports/gift-items.port";

/** Query keys owned by this slice. */
const giftKeys = { all: ["admin", "gift-items"] as const };

export function useGiftItemsQueryAdapter(service: GiftItemsServicePort): GiftItemsQueryPort {
  return {
    useGiftItems: () =>
      useQuery({ queryKey: giftKeys.all, queryFn: () => service.list(), staleTime: 30_000 }),
    useSave: () => {
      const client = useQueryClient();
      return useMutation({
        mutationFn: ({ input, id }) => service.save(input, id),
        onSuccess: () => client.invalidateQueries({ queryKey: giftKeys.all }),
      });
    },
  };
}
