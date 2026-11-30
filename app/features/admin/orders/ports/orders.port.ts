import type {
  InfiniteData,
  UseInfiniteQueryReturnType,
  UseMutationReturnType,
  UseQueryReturnType,
} from "@tanstack/vue-query";
import type { Ref } from "vue";
import type { OrderStatus } from "../domain/order-status";
import type { OrderDetail, OrderFilters, OrderPage } from "../domain/order-types";

export interface OrdersServicePort {
  list: (filters: OrderFilters, before: string | null) => Promise<OrderPage>;
  detail: (reference: string) => Promise<OrderDetail>;
  move: (
    reference: string,
    status: OrderStatus,
    note: string,
  ) => Promise<{ reference: string; status: OrderStatus }>;
}

export interface OrdersQueryPort {
  useOrderList: (
    filters: Ref<OrderFilters>,
  ) => UseInfiniteQueryReturnType<InfiniteData<OrderPage, string | null>, Error>;
  useOrderDetail: (reference: () => string) => UseQueryReturnType<OrderDetail, Error>;
  useMoveOrder: () => UseMutationReturnType<
    { reference: string; status: OrderStatus },
    Error,
    { reference: string; status: OrderStatus; note: string },
    unknown
  >;
}
