import * as yup from "yup";
import type { PageInfo } from "~/shared/paging";

/**
 * The site's photo library (admin → Photos, bucket site-media). One schema for the admin screen
 * and server/api/admin/media. THE CONSENT RULE: a photo that shows a child is only shown on the
 * website once its guardian consent is "granted" (the database refuses "not required" for a
 * child; NBlobImage won't render a "pending" one). Stock photos never go in here.
 */
export type Consent = "granted" | "pending" | "not_required";

export const CONSENT_OPTIONS: { value: Consent; label: string }[] = [
  { value: "granted", label: "Guardian consent given" },
  { value: "pending", label: "Consent not given yet (won't be shown)" },
  { value: "not_required", label: "Not needed (no child in the photo)" },
];

export const mediaSchema = yup
  .object({
    alt: yup
      .string()
      .trim()
      .required("Describe what the photo shows (read aloud to blind visitors).")
      .max(300),
    showsChild: yup.boolean().default(false),
    consent: yup.mixed<Consent>().oneOf(["granted", "pending", "not_required"]).default("pending"),
    credit: yup.string().trim().max(200).default(""),
  })
  .test(
    "child-consent",
    "A photo that shows a child needs the guardian's consent (or stays hidden as “not given yet”).",
    (m) => !(m.showsChild && m.consent === "not_required"),
  );
export type MediaInput = yup.InferType<typeof mediaSchema>;

export const MAX_MEDIA_BYTES = 4 * 1024 * 1024;

export interface AdminMedia {
  id: string;
  url: string;
  alt: string;
  showsChild: boolean;
  consent: Consent;
  credit: string;
  createdAt: string;
}

export interface MediaPage extends PageInfo {
  items: AdminMedia[];
}

/** May the website show it? */
export const mediaShowable = (m: { showsChild: boolean; consent: Consent }) =>
  !m.showsChild || m.consent === "granted";
