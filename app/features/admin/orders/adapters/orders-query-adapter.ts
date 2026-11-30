import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { orderKeys } from "../infrastructure/order-keys";
import type { OrdersQueryPort, OrdersServicePort } from "../ports/orders.port";

export function useOrdersQueryAdapter(service: OrdersServicePort): OrdersQueryPort {
  return {
    useOrderList: (filters) =>
      useInfiniteQuery({
        queryKey: computed(() => orderKeys.list({ ...filters.value })),
        queryFn: ({ pageParam }) => service.list(filters.value, pageParam),
        initialPageParam: null as string | null,
        getNextPageParam: (last) => last.nextBefore,
        staleTime: 30_000,
      }),
    useOrderDetail: (reference) =>
      useQuery({
        queryKey: computed(() => orderKeys.detail(reference())),
        queryFn: () => service.detail(reference()),
        staleTime: 0, // signed photo links expire: always fresh
      }),
    useMoveOrder: () => {
      const client = useQueryClient();
      return useMutation({
        mutationFn: ({ reference, status, note }) => service.move(reference, status, note),
        onSuccess: () => client.invalidateQueries({ queryKey: orderKeys.root }),
      });
    },
  };
}
