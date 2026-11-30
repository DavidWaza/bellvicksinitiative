import type { UseMutationReturnType, UseQueryReturnType } from "@tanstack/vue-query";
import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import type { OrderStatus } from "../domain/order-status";
import type { OrderDetail, OrderFilters, OrderPage } from "../domain/order-types";

export interface OrdersServicePort {
  list: (ask: OrderFilters & PageAsk) => Promise<OrderPage>;
  detail: (reference: string) => Promise<OrderDetail>;
  move: (
    reference: string,
    status: OrderStatus,
    note: string,
  ) => Promise<{ reference: string; status: OrderStatus }>;
}

export interface OrdersQueryPort {
  useOrderList: (ask: Ref<OrderFilters & PageAsk>) => UseQueryReturnType<OrderPage, Error>;
  useOrderDetail: (reference: () => string) => UseQueryReturnType<OrderDetail, Error>;
  useMoveOrder: () => UseMutationReturnType<
    { reference: string; status: OrderStatus },
    Error,
    { reference: string; status: OrderStatus; note: string },
    unknown
  >;
}
