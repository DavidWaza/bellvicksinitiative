import type { Database } from "~/shared/database.types";

type Tables = Database["public"]["Tables"];

export type AuditEntry = Pick<
  Tables["audit_log"]["Row"],
  "id" | "actor_email" | "action" | "entity" | "entity_id" | "before" | "after" | "at"
>;

export type EmailEntry = Pick<
  Tables["email_outbox"]["Row"],
  | "to_email"
  | "inbox"
  | "subject"
  | "status"
  | "related_type"
  | "related_id"
  | "created_at"
  | "last_error"
>;

export interface ActivityPage {
  entries: AuditEntry[];
  nextBefore: string | null;
  emails: EmailEntry[];
}

/** Plain words for the audit log's actions. */
export const ACTION_LABELS: Record<string, string> = {
  "order.status": "changed an order's status",
  "donation.status": "changed a donation's status",
  "form.update": "updated a form submission",
};
