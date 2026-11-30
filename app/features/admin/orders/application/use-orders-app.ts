import type { Ref } from "vue";
import type { OrderStatus } from "../domain/order-status";
import type { OrderFilters } from "../domain/order-types";
import type { OrdersQueryPort } from "../ports/orders.port";

/** Orders use cases: browse and filter (keyset pages), open one, move it on. */
export function useOrderListApp(options: {
  deps: { queryPort: OrdersQueryPort };
  filters: Ref<OrderFilters>;
}) {
  const query = options.deps.queryPort.useOrderList(options.filters);
  const orders = computed(() => query.data.value?.pages.flatMap((p) => p.orders) ?? []);
  return {
    orders,
    isLoading: query.isLoading,
    error: query.error,
    hasMore: computed(() => Boolean(query.hasNextPage.value)),
    loadingMore: query.isFetchingNextPage,
    loadMore: () => query.fetchNextPage(),
  };
}

export function useOrderDetailApp(options: {
  deps: { queryPort: OrdersQueryPort };
  reference: () => string;
}) {
  const query = options.deps.queryPort.useOrderDetail(options.reference);
  const move = options.deps.queryPort.useMoveOrder();
  return {
    detail: query.data,
    isLoading: query.isLoading,
    error: query.error,
    refresh: () => query.refetch(),
    moving: move.isPending,
    /** Moves the order on, then waits for the refreshed order, so the page shows the new state. */
    moveTo: async (status: OrderStatus, note: string) => {
      const result = await move.mutateAsync({ reference: options.reference(), status, note });
      await query.refetch();
      return result;
    },
  };
}
