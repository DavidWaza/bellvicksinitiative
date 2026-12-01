import type { Database } from "~/shared/database.types";
import type { StatusTone } from "~/utils/status";

/**
 * Order statuses and the moves staff may make (docs/backend-architecture.md §4.6). Shared by the
 * admin screens (which buttons to show) and server/api/admin/orders (which moves to accept), so
 * the two can never disagree. "paid" is only ever set by Paystack (verify/webhook), never by staff.
 */
export type OrderStatus = Database["public"]["Enums"]["order_status"];
export type OrderKind = Database["public"]["Enums"]["order_kind"];
type StaffRole = Database["public"]["Enums"]["staff_role"];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Awaiting payment",
  paid: "Paid",
  in_production: "In production",
  shipped: "Shipped",
  delivered: "Delivered",
  given: "Given to children",
  refunded: "Refunded",
  cancelled: "Cancelled",
  abandoned: "Abandoned",
};

/** Visual tone per status (NBadge tones). */
export const ORDER_STATUS_TONES: Record<OrderStatus, StatusTone> = {
  pending: "attention",
  paid: "success",
  in_production: "info",
  shipped: "info",
  delivered: "success",
  given: "success",
  refunded: "neutral",
  cancelled: "danger",
  abandoned: "neutral",
};

export const ORDER_KIND_LABELS: Record<OrderKind, string> = {
  storybook: "Storybook",
  shop: "Giving Shop",
};

/** Where an order may go next. Refunds happen in the Paystack dashboard; staff only record them. */
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: ["cancelled"],
  abandoned: ["cancelled"],
  paid: ["in_production", "given", "refunded", "cancelled"],
  in_production: ["shipped", "refunded"],
  shipped: ["delivered", "refunded"],
  delivered: ["refunded"],
  given: ["refunded"],
  refunded: [],
  cancelled: [],
};

/** Who may make a move: recording a refund is finance's; production and delivery are fulfilment's. */
const MOVERS: Record<OrderStatus, StaffRole[]> = {
  refunded: ["owner", "admin", "finance"],
  in_production: ["owner", "admin", "fulfilment"],
  shipped: ["owner", "admin", "fulfilment"],
  delivered: ["owner", "admin", "fulfilment"],
  given: ["owner", "admin", "fulfilment"],
  cancelled: ["owner", "admin", "fulfilment"],
  pending: [],
  paid: [],
  abandoned: [],
};

/** The moves this role may make from `from` (for buttons, and checked again on the server). */
export function allowedMoves(from: OrderStatus, role: StaffRole): OrderStatus[] {
  return NEXT[from].filter((to) => MOVERS[to].includes(role));
}

/** Roles that may see orders at all. */
export const ORDER_READERS: StaffRole[] = ["owner", "admin", "fulfilment", "finance"];
