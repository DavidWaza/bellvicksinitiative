import type { Database } from "~/shared/database.types";
import type { PageInfo } from "~/shared/paging";

type Tables = Database["public"]["Tables"];

export type AuditEntry = Pick<
  Tables["audit_log"]["Row"],
  "id" | "actor_email" | "action" | "entity" | "entity_id" | "before" | "after" | "at"
>;

export type EmailEntry = Pick<
  Tables["email_outbox"]["Row"],
  | "id"
  | "attempts"
  | "to_email"
  | "inbox"
  | "subject"
  | "status"
  | "related_type"
  | "related_id"
  | "created_at"
  | "last_error"
>;

export interface ActivityPage extends PageInfo {
  entries: AuditEntry[];
}

export interface EmailPage extends PageInfo {
  emails: EmailEntry[];
}

/** Email statuses staff can filter by. */
export const EMAIL_STATUS_LABELS: Record<string, string> = {
  failed: "Failed (being retried)",
  bounced: "Bounced",
  delayed: "Delayed",
  sent: "Sent",
  delivered: "Delivered",
  pending: "Sending",
};

/** Plain words for the audit log's actions. */
export const ACTION_LABELS: Record<string, string> = {
  "order.status": "changed an order's status",
  "donation.status": "changed a donation's status",
  "form.update": "updated a form submission",
  "product.create": "added a product",
  "product.update": "edited a product",
  "product.status": "changed a product's shop status",
  "product.delete": "deleted a product",
  "product.photo.add": "added a product photo",
  "product.photo.order": "rearranged product photos",
  "product.photo.remove": "removed a product photo",
  "gift_item.create": "added a “Give to a child” item",
  "gift_item.update": "edited a “Give to a child” item",
  "item_offer.update": "updated an item offer",
  "item_offer.convert": "made a product from an item offer",
  "settings.update": "changed settings",
};
