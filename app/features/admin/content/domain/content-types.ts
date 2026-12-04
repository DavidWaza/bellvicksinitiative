import type { PageInfo } from "~/shared/paging";
import type { PublishStatus } from "./content-forms";

/** A library photo as the editors show it (a small preview and whether it may be shown). */
export interface MediaRef {
  id: string;
  url: string;
  alt: string;
  showsChild: boolean;
  consent: "granted" | "pending" | "not_required";
}

export interface AdminHome {
  impact: Record<string, number | null>;
  story: {
    intro: string;
    quote: string;
    attribution: string;
    mediaId: string | null;
    media: MediaRef | null;
  };
  cacNumber: string;
  updatedAt: string | null;
}

export interface AdminCause {
  slug: string;
  location: string;
  focusArea: string;
  tag: string;
  position: number;
  /** Shown on the website. */
  published: boolean;
  title: string;
  summary: string;
  /** Paragraphs separated by a blank line. */
  description: string;
  /** One per line. */
  supports: string;
  status: string;
  raisedNgn: number | null;
  goalNgn: number | null;
  mediaId: string | null;
  media: MediaRef | null;
  updatedAt: string | null;
}

export interface AdminPostSummary {
  id: string;
  slug: string;
  kind: "news" | "story";
  title: string;
  status: PublishStatus;
  publishedAt: string | null;
  updatedAt: string;
}

export interface AdminPostPage extends PageInfo {
  posts: AdminPostSummary[];
}

export interface AdminPost extends AdminPostSummary {
  category: string;
  excerpt: string;
  body: string;
  mediaId: string | null;
  media: MediaRef | null;
}

export interface AdminTestimonial {
  id: string;
  quote: string;
  name: string;
  role: string;
  status: PublishStatus;
  sort: number;
}

export interface AdminTeamMember {
  id: string;
  name: string;
  role: string;
  /** Plain paragraphs separated by blank lines. */
  bio: string;
  mediaId: string | null;
  media: MediaRef | null;
  status: PublishStatus;
  sort: number;
}
