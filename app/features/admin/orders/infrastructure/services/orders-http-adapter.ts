import type { OrderDetail, OrderPage } from "../../domain/order-types";
import type { OrdersServicePort } from "../../ports/orders.port";

/** REAL: our server's /api/admin/orders (as the signed-in staff member; RLS applies). */
export default function useOrdersHttpAdapter(): OrdersServicePort {
  return {
    list: (f, before) =>
      adminFetch<OrderPage>("/api/admin/orders", {
        query: {
          status: f.status || undefined,
          kind: f.kind || undefined,
          q: f.q || undefined,
          before: before ?? undefined,
        },
      }),
    detail: (reference) =>
      adminFetch<OrderDetail>(`/api/admin/orders/${encodeURIComponent(reference)}`),
    move: (reference, status, note) =>
      adminFetch(`/api/admin/orders/${encodeURIComponent(reference)}`, {
        method: "PATCH",
        body: { status, note },
      }),
  };
}
