import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import { useOrdersQueryAdapter } from "../adapters/orders-query-adapter";
import { useOrderDetailApp, useOrderListApp } from "../application/use-orders-app";
import type { OrderFilters } from "../domain/order-types";
import useOrdersHttpAdapter from "../infrastructure/services/orders-http-adapter";

/** Composition root for the admin's orders list (our server: /api/admin/orders). */
export function useAdminOrders(ask: Ref<OrderFilters & PageAsk>) {
  const queryPort = useOrdersQueryAdapter(useOrdersHttpAdapter());
  return useOrderListApp({ deps: { queryPort }, ask });
}

/** Composition root for one order. */
export function useAdminOrder(reference: () => string) {
  const queryPort = useOrdersQueryAdapter(useOrdersHttpAdapter());
  return useOrderDetailApp({ deps: { queryPort }, reference });
}
