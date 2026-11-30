import type { Ref } from "vue";
import type { OrderStatus } from "../domain/order-status";
import type { PageAsk } from "~/shared/paging";
import type { OrderFilters } from "../domain/order-types";
import type { OrdersQueryPort } from "../ports/orders.port";

/** Orders use cases: browse and filter page by page, open one, move it on. */
export function useOrderListApp(options: {
  deps: { queryPort: OrdersQueryPort };
  ask: Ref<OrderFilters & PageAsk>;
}) {
  const query = options.deps.queryPort.useOrderList(options.ask);
  return {
    orders: computed(() => query.data.value?.orders ?? []),
    total: computed(() => query.data.value?.total ?? 0),
    /** The page the server actually returned. */
    servedPage: computed(() => query.data.value?.page),
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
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
