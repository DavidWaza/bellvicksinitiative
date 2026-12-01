import type { Database } from "~/shared/database.types";
import type { StatusTone } from "~/utils/status";

/**
 * Donations in the admin: one-off gifts paid through Paystack, and pledges (one-off or monthly)
 * the team follows up. Shared by the admin screens and server/api/admin/donations. "paid" is set
 * only by Paystack; refunds are made in the Paystack dashboard and only RECORDED here.
 */
export type DonationStatus = Database["public"]["Enums"]["donation_status"];
export type DonationKind = Database["public"]["Enums"]["donation_kind"];
type StaffRole = Database["public"]["Enums"]["staff_role"];

export const DONATION_STATUS_LABELS: Record<DonationStatus, string> = {
  pending: "Awaiting payment",
  paid: "Paid",
  pledged: "Pledged",
  followed_up: "Followed up",
  received: "Received",
  lapsed: "Lapsed",
  refunded: "Refunded",
  abandoned: "Abandoned",
};

export const DONATION_STATUS_TONES: Record<DonationStatus, StatusTone> = {
  pending: "attention",
  paid: "success",
  pledged: "attention",
  followed_up: "info",
  received: "success",
  lapsed: "danger",
  refunded: "neutral",
  abandoned: "neutral",
};

export const DONATION_KIND_LABELS: Record<DonationKind, string> = {
  one_off: "One-off gift",
  monthly: "Monthly (Paystack)",
  pledge: "Pledge",
  monthly_pledge: "Monthly pledge",
};

const NEXT: Record<DonationStatus, DonationStatus[]> = {
  pledged: ["followed_up", "received", "lapsed"],
  followed_up: ["received", "lapsed"],
  lapsed: ["followed_up", "received"],
  paid: ["refunded"],
  pending: [],
  received: [],
  refunded: [],
  abandoned: [],
};

/** Where a donation may go next (finance, admin, owner). */
export const donationMoves = (from: DonationStatus): DonationStatus[] => NEXT[from];

/** Roles that see and handle donations. */
export const DONATION_HANDLERS: StaffRole[] = ["owner", "admin", "finance"];
