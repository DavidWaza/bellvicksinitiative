import type { Database } from "~/shared/database.types";
import type { StatusTone } from "~/utils/status";

/**
 * Website forms in the admin: contact, volunteer, mentor, partner, homepage sign-ups (all in
 * `form_submissions`). Shared by the admin screens and server/api/admin/forms.
 */
export type SubmissionStatus = Database["public"]["Enums"]["submission_status"];
type StaffRole = Database["public"]["Enums"]["staff_role"];

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  new: "New",
  in_review: "In review",
  approved: "Approved",
  declined: "Declined",
  closed: "Closed",
};

export const SUBMISSION_STATUS_TONES: Record<SubmissionStatus, StatusTone> = {
  new: "attention",
  in_review: "info",
  approved: "success",
  declined: "danger",
  closed: "neutral",
};

export const FORM_LABELS: Record<string, string> = {
  contact: "Contact",
  volunteer: "Volunteer",
  mentor: "Mentor",
  partner: "Partner",
  interest: "Homepage sign-up",
};

/** Roles that see and handle forms. */
export const FORM_HANDLERS: StaffRole[] = ["owner", "admin", "programmes"];

/** Field names → readable labels ("partnershipType" → "Partnership type"). */
export function fieldLabel(key: string): string {
  const words = key.replace(/([A-Z])/g, " $1").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
