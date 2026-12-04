import type { PublicCause } from "./causes";
import type { ImageSlot } from "./image";

/**
 * The site's editable content (Phase 6), as the public pages receive it from
 * GET /api/public/content (server/utils/site-content.ts). Staff edit it in the admin. `null` means
 * "not filled in yet": each page shows its "content needed" placeholder in development and hides
 * that part in production. Nothing here is ever invented.
 *
 * Images are photos from the admin's library. A photo that shows a child arrives with
 * consent "pending" until its guardian consent is "granted", and NBlobImage won't show it.
 */
type PostKind = "news" | "story";

export interface PostSummary {
  slug: string;
  kind: PostKind;
  title: string;
  category: string;
  excerpt: string;
  /** ISO date (yyyy-mm-dd). */
  publishedAt: string;
  image: ImageSlot | null;
}

export interface PostDetail extends PostSummary {
  /** One string per paragraph. */
  body: string[];
}

export interface SiteContent {
  /** Impact figures by id (IMPACT_FIGURES). */
  impact: Record<string, number | null>;
  story: {
    intro: string | null;
    quote: string | null;
    attribution: string | null;
    image: ImageSlot | null;
  };
  /** The published causes, in the order staff set (shared/causes.ts). */
  causes: PublicCause[];
  /** Published posts, newest first. */
  posts: PostSummary[];
  testimonials: { id: string; quote: string; name: string; role: string }[];
  team: { id: string; name: string; role: string; bio: string; image: ImageSlot | null }[];
  /** The Corporate Affairs Commission registration number. */
  cacNumber: string | null;
}

/**
 * The homepage's impact figures (labels are fixed; the numbers are entered in the admin).
 * DUPLICATED in features/site/home (its copy keeps the icons and suffixes): keep the ids in step.
 */
export const IMPACT_FIGURES = [
  { id: "children", label: "Children reached" },
  { id: "communities", label: "Communities served" },
  { id: "volunteers", label: "Volunteers" },
  { id: "books", label: "Books delivered" },
] as const;

/** "Leave a blank line between paragraphs": text → paragraphs. */
export const toParagraphs = (text: string | null | undefined) =>
  (text ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
