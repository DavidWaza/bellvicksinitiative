import type { Database } from "~/shared/database.types";
import type { PageInfo } from "~/shared/paging";
import type { OrderStatus } from "./order-status";

type Row<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];

/** One row of the orders list. */
export type OrderSummary = Pick<
  Row<"orders">,
  | "reference"
  | "kind"
  | "status"
  | "customer_name"
  | "customer_email"
  | "total_kobo"
  | "currency"
  | "created_at"
  | "paid_at"
>;

export interface OrderPage extends PageInfo {
  orders: OrderSummary[];
}

export interface OrderFilters {
  status: OrderStatus | "";
  kind: "storybook" | "shop" | "";
  q: string;
}

/** One order, everything staff need to fulfil it. Files are short-lived signed links. */
export interface OrderDetail {
  order: Row<"orders">;
  lines: Row<"order_lines">[];
  events: Pick<Row<"order_events">, "type" | "note" | "at" | "actor_id">[];
  files: { id: string; kind: string; lineId: string | null; url: string }[];
  emails: Pick<
    Row<"email_outbox">,
    "to_email" | "inbox" | "subject" | "status" | "created_at" | "sent_at" | "last_error"
  >[];
  moves: OrderStatus[];
}

/** Child details saved on a storybook line. */
export interface ChildOnLine {
  name?: string;
  age?: number;
  gender?: string;
  eyeColour?: string;
  from?: string;
  dedication?: string;
  answers?: Record<string, string>;
}
