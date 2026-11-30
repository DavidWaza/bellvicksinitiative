import type { Database } from "~/shared/database.types";
import type { PageInfo } from "~/shared/paging";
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

export interface DonationPage extends PageInfo {
  donations: DonationRow[];
}

export interface DonationFilters {
  status: DonationStatus | "";
  kind: DonationKind | "";
}
