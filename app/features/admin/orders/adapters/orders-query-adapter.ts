import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { orderKeys } from "../infrastructure/order-keys";
import type { OrdersQueryPort, OrdersServicePort } from "../ports/orders.port";

export function useOrdersQueryAdapter(service: OrdersServicePort): OrdersQueryPort {
  return {
    useOrderList: (ask) =>
      useQuery({
        queryKey: computed(() => orderKeys.list({ ...ask.value })),
        queryFn: () => service.list(ask.value),
        placeholderData: keepPreviousData, // the current page stays while the next one loads
        ...ADMIN_LIVE, // utils/admin-live.ts
      }),
    useOrderDetail: (reference) =>
      useQuery({
        queryKey: computed(() => orderKeys.detail(reference())),
        queryFn: () => service.detail(reference()),
        ...ADMIN_FRESH, // utils/admin-live.ts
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
