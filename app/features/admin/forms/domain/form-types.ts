import type { Database } from "~/shared/database.types";
import type { SubmissionStatus } from "./form-status";

type Row = Database["public"]["Tables"]["form_submissions"]["Row"];

export type Submission = Pick<
  Row,
  | "id"
  | "form"
  | "inbox"
  | "status"
  | "name"
  | "email"
  | "payload"
  | "notes"
  | "created_at"
  | "updated_at"
>;

export interface SubmissionPage {
  submissions: Submission[];
  nextBefore: string | null;
}

export interface SubmissionFilters {
  form: string;
  status: SubmissionStatus | "";
}
