import type { Database } from "~/shared/database.types";
import type { DonationKind, DonationStatus } from "./donation-status";

type Row = Database["public"]["Tables"]["donations"]["Row"];

export type DonationRow = Pick<
  Row,
  | "reference"
  | "kind"
  | "status"
  | "amount_minor"
  | "currency"
  | "target"
  | "donor_name"
  | "donor_email"
  | "message"
  | "created_at"
  | "paid_at"
> & { moves: DonationStatus[] };

export interface DonationPage {
  donations: DonationRow[];
  nextBefore: string | null;
}

export interface DonationFilters {
  status: DonationStatus | "";
  kind: DonationKind | "";
}
