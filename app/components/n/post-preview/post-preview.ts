import type { ImageSlot } from "~/shared/image";

/** What <NPostPreview> shows: a news post or story, opened from its card. */
export interface PostPreviewItem {
  slug: string;
  title: string;
  category?: string;
  /** ISO date (yyyy-mm-dd). */
  publishedAt?: string;
  excerpt?: string;
  image: ImageSlot;
  /** The full article's page. */
  href: string;
}
