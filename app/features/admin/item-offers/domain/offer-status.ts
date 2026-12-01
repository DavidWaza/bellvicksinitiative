import type { Database } from "~/shared/database.types";
import type { StatusTone } from "~/utils/status";
import type { PageInfo } from "~/shared/paging";

/**
 * Item offers ("Donate an item" on the shop) and the moves staff may make. Shared by the admin
 * screen (which buttons to show) and server/api/admin/item-offers (which moves to accept).
 *   new → reviewing → accepted → collected → listed (only by "Create product"); declined at any
 *   point before listing (with a reason), and a declined offer can be reopened.
 */
export type OfferStatus = Database["public"]["Enums"]["item_donation_status"];

export const OFFER_STATUS_LABELS: Record<OfferStatus, string> = {
  new: "New",
  reviewing: "Reviewing",
  accepted: "Accepted",
  collected: "Collected",
  listed: "In the shop",
  declined: "Declined",
};
export const OFFER_STATUS_TONES: Record<OfferStatus, StatusTone> = {
  new: "attention",
  reviewing: "info",
  accepted: "success",
  collected: "success",
  listed: "success",
  declined: "danger",
};

const MOVES: Record<OfferStatus, OfferStatus[]> = {
  new: ["reviewing", "declined"],
  reviewing: ["accepted", "declined"],
  accepted: ["collected", "declined"],
  collected: ["declined"],
  listed: [],
  declined: ["reviewing"],
};
export const offerMoves = (from: OfferStatus) => MOVES[from];

/** The button label for a move. */
export const OFFER_MOVE_LABELS: Record<OfferStatus, string> = {
  new: "",
  reviewing: "Start reviewing",
  accepted: "Accept",
  collected: "Mark collected",
  listed: "",
  declined: "Decline",
};

/** An offer can become a draft product once it's accepted. */
export const canConvert = (s: OfferStatus) => s === "accepted" || s === "collected";

/** Labels for the donor's answers (features/site/shop/domain/item-donation.ts). */
const FIELD_LABELS: Record<string, string> = {
  itemName: "Item",
  category: "Category",
  condition: "Condition",
  quantity: "Quantity",
  description: "Description",
  estimatedValue: "Estimated value (₦)",
  hasReceipt: "Has a receipt",
  noReceiptReason: "No receipt because",
  handover: "Handover",
  address: "Pickup address",
  city: "City",
  state: "State",
  donorKind: "Donor is",
  organisation: "Organisation",
  fullName: "Contact person",
  whatsapp: "WhatsApp",
  email: "Email",
  bestTime: "Best time to reach",
  notes: "Other information",
  resellable: "Confirmed resellable",
};
export const offerFieldLabel = (key: string) => FIELD_LABELS[key] ?? key;

export interface OfferFile {
  kind: "photo" | "receipt" | "proof";
  /** Signed link, valid for 5 minutes. */
  url: string | null;
  isPdf: boolean;
}

export interface ItemOffer {
  id: string;
  reference: string;
  status: OfferStatus;
  itemName: string;
  contactName: string;
  whatsapp: string;
  email: string;
  payload: Record<string, unknown>;
  declineReason: string;
  notes: string;
  productId: string | null;
  files: OfferFile[];
  createdAt: string;
}

export interface OfferPage extends PageInfo {
  offers: ItemOffer[];
}

export interface OfferChange {
  status?: OfferStatus;
  notes?: string;
  declineReason?: string;
}

export interface OfferFilters {
  status: OfferStatus | "";
}
