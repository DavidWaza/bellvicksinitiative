import type { StaffRole } from "~/utils/admin-routing";

/** The signed-in staff member, as the admin shows them. */
export interface AdminMe {
  email: string;
  name: string;
  role: StaffRole;
}

/** What step 1 (password) asks for next. */
export type LoginNext = { step: "mfa"; factorId: string } | { step: "enroll"; factorId: "" };

/** First-time authenticator setup: scan `qr`, or type `secret` into the app. */
export interface Enrolment {
  factorId: string;
  qr: string;
  secret: string;
}

/** Strong-enough password for staff (checked again on the server). */
export const MIN_PASSWORD = 12;
