/**
 * Direct uploads (docs/backend-architecture.md, Phase 5). The browser sends files STRAIGHT to
 * private storage with one-time links from our server (POST /api/uploads), so a form's request
 * to our server stays tiny: Vercel's 4.5 MB request limit no longer matters. Shared by the browser
 * (utils/direct-upload.ts) and the server (server/utils/uploads.ts), so both apply the same rules.
 *
 * Each form ("purpose") says how many files it may send, of which types, and how large. The
 * endpoint that receives the form still decides which field names it accepts.
 */
export type UploadPurpose = "storybook" | "order" | "sponsorship" | "item-donation";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const IMAGES_OR_PDF = [...IMAGE_TYPES, "application/pdf"] as const;

export interface UploadRule {
  maxFiles: number;
  /** Bytes per file. The bucket itself refuses anything over 10 MB. */
  maxBytes: number;
  types: readonly string[];
}

const MB = 1024 * 1024;

export const UPLOAD_RULES: Record<UploadPurpose, UploadRule> = {
  /** The questionnaire: the child's photo. */
  storybook: { maxFiles: 1, maxBytes: 10 * MB, types: IMAGE_TYPES },
  /** Storybook checkout: each child's photo and each book's cover (20 books at most). */
  order: { maxFiles: 40, maxBytes: 10 * MB, types: IMAGE_TYPES },
  /** Back to School: passports and document copies. */
  sponsorship: { maxFiles: 12, maxBytes: 10 * MB, types: IMAGE_TYPES },
  /** "Donate an item": up to 4 photos, plus a receipt or proof (image or PDF). */
  "item-donation": { maxFiles: 6, maxBytes: 10 * MB, types: IMAGES_OR_PDF },
};

/** A form field name: letters, digits and dashes (it becomes part of a storage path). */
export const UPLOAD_FIELD = /^[A-Za-z][A-Za-z0-9-]{0,40}$/;

/** What the browser asks for. */
export interface UploadAsk {
  purpose: UploadPurpose;
  files: { field: string; type: string; bytes: number }[];
}

/** What our server answers: one upload link per file (same order), and the ticket for the form. */
export interface UploadGrant {
  ticket: string;
  links: { field: string; url: string }[];
}
