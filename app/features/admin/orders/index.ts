// Barrel: domain, query keys and port types only (ARCHITECTURE §9.2).
export * from "./domain/order-status";
export * from "./domain/order-types";
export { orderKeys } from "./infrastructure/order-keys";
export type { OrdersQueryPort, OrdersServicePort } from "./ports/orders.port";
