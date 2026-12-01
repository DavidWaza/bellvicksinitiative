import type { ImageSlot } from "./image";
import { photo, type StockPhotoKey } from "./photos";
import { FOCUS_AREA_SLUGS, type FocusAreaSlug } from "./site-routes";

/**
 * Causes live in the database (admin → Causes): staff add, edit and delete them, with their
 * location, focus area, tag and order. The site receives the PUBLISHED ones, in order, from
 * GET /api/public/content (server/utils/site-content.ts). Every slice that shows causes (causes,
 * home, donate, programmes) maps this one shape to its own read model.
 */
export type CauseStatusValue = "active" | "closing_soon" | "funded" | "upcoming";

export interface PublicCause {
  slug: string;
  title: string;
  /** The town, e.g. "Keffi". The /causes location filter is built from these. */
  location: string;
  focusArea: FocusAreaSlug;
  /** e.g. "SDG 2 · Zero Hunger"; null when there's none. */
  tag: string | null;
  summary: string;
  /** One string per paragraph. */
  description: string[];
  supports: string[];
  /** null = not filled in yet (each page shows its "content needed" placeholder). */
  status: CauseStatusValue | null;
  /** Real figures in naira, or null (not filled in). */
  raised: number | null;
  goal: number | null;
  /** The photo chosen in the admin, or null (see causeImage for the stand-in). */
  image: ImageSlot | null;
}

export const FOCUS_AREA_OPTIONS: { value: FocusAreaSlug; label: string }[] = [
  { value: "education", label: "Education" },
  { value: "health", label: "Health" },
  { value: "skill-development", label: "Skill development" },
  { value: "sustainability", label: "Sustainability" },
  { value: "community", label: "Community" },
  { value: "mentorship", label: "Mentorship" },
];
export const isFocusArea = (v: unknown): v is FocusAreaSlug =>
  (FOCUS_AREA_SLUGS as readonly unknown[]).includes(v);

/** Stock stand-ins: the original causes keep theirs; a new cause gets one for its focus area. */
const STOCK_BY_SLUG: Record<string, StockPhotoKey> = {
  "keffi-books": "childrenWithBooks",
  "gwagwalada-books": "pupilsWriting",
  "gwagwalada-food": "familyPortraitMeal",
  "lokoja-water": "waterWalk",
};
const STOCK_BY_FOCUS: Record<FocusAreaSlug, StockPhotoKey> = {
  education: "classroomPupils",
  health: "familyMeal",
  "skill-development": "youthCircle",
  sustainability: "waterWalk",
  community: "villageGathering",
  mentorship: "mentorLaptop",
};

/** The cause's photo from the admin, else its slot (/images/causes/<slug>.jpg) with a stock stand-in. */
export function causeImage(
  cause: Pick<PublicCause, "slug" | "focusArea" | "title" | "image">,
): ImageSlot {
  return (
    cause.image ??
    photo(
      `/images/causes/${cause.slug}.jpg`,
      STOCK_BY_SLUG[cause.slug] ?? STOCK_BY_FOCUS[cause.focusArea],
      cause.title,
    )
  );
}

/**
 * The causes as they were before the database (their real wording from the old site), used ONLY
 * when the database isn't configured, so a local copy without Supabase still has its causes.
 * Migration 20261201001200 wrote the same four into the database.
 */
export const BUILT_IN_CAUSES: PublicCause[] = [
  {
    slug: "keffi-books",
    title: "Books for children in Keffi",
    location: "Keffi",
    focusArea: "education",
    tag: null,
    summary: "New educational supplies for out-of-school children.",
    description: [
      "Many children in and around Keffi are out of school. This cause provides new books and educational supplies so that they can learn, read and keep up their schooling.",
      "Supplies are distributed with the help of local communities and partners, so they reach the children who need them most.",
    ],
    supports: [
      "New books for children to keep",
      "Exercise books, pencils and learning supplies",
      "Getting supplies to children through local partners",
    ],
    status: null,
    raised: null,
    goal: null,
    image: null,
  },
  {
    slug: "gwagwalada-books",
    title: "Books for children in Gwagwalada",
    location: "Gwagwalada",
    focusArea: "education",
    tag: null,
    summary: "New educational supplies for out-of-school children.",
    description: [
      "This cause brings new books and educational supplies to out-of-school children in Gwagwalada, giving them the tools to learn.",
      "It is part of our wider book drive work: every child deserves a story of their own.",
    ],
    supports: [
      "New books for children to keep",
      "Learning supplies",
      "Reading support through our book drives",
    ],
    status: null,
    raised: null,
    goal: null,
    image: null,
  },
  {
    slug: "gwagwalada-food",
    title: "Healthy food for families in Gwagwalada",
    location: "Gwagwalada",
    focusArea: "health",
    tag: "SDG 2 · Zero Hunger",
    summary: "A healthy food supply for the community.",
    description: [
      "Hungry children can't learn. This cause supports vulnerable families in Gwagwalada with a healthy food supply.",
      "It contributes to the UN's Sustainable Development Goal 2: Zero Hunger.",
    ],
    supports: ["Healthy food for vulnerable families", "Better nutrition for growing children"],
    status: null,
    raised: null,
    goal: null,
    image: null,
  },
  {
    slug: "lokoja-water",
    title: "Clean water for Lokoja",
    location: "Lokoja",
    focusArea: "sustainability",
    tag: null,
    summary: "Portable, clean water supply for the community.",
    description: [
      "Clean water is the foundation of good health. This cause provides a portable, clean water supply for communities in Lokoja.",
      "Safe water means fewer illnesses, more time in school and healthier families.",
    ],
    supports: [
      "A portable, clean water supply",
      "Healthier families and fewer water-borne illnesses",
    ],
    status: null,
    raised: null,
    goal: null,
    image: null,
  },
];

/** The different locations, in the order causes first mention them (for the filter). */
export const causeLocations = (causes: { location: string }[]) => [
  ...new Set(causes.map((c) => c.location.trim()).filter(Boolean)),
];
