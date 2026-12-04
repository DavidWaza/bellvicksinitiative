import * as yup from "yup";
import type { Database } from "~/shared/database.types";
import { FOCUS_AREA_OPTIONS } from "~/shared/causes";
import { IMPACT_FIGURES } from "~/shared/site-content";

/**
 * The site's content as staff edit it (admin → Homepage, Causes, News, People). ONE schema per
 * form, used by the admin screens and by server/api/admin/content/*, so both always agree.
 * Money is typed in naira and stored in kobo. Nothing is ever pre-filled with invented values:
 * an empty figure means "not shown yet".
 */
type StaffRole = Database["public"]["Enums"]["staff_role"];
export type PublishStatus = Database["public"]["Enums"]["publish_status"];

/** Who may edit the site's content (the database's own rules say the same). */
export const CONTENT_EDITORS: StaffRole[] = ["owner", "admin", "content_editor"];

export const CAUSE_STATUS_OPTIONS = [
  { value: "", label: "Not shown" },
  { value: "active", label: "Active" },
  { value: "closing_soon", label: "Closing soon" },
  { value: "funded", label: "Funded" },
  { value: "upcoming", label: "Upcoming" },
] as const;

/** A whole number of naira, or "" (not filled in). */
const optionalNaira = yup
  .number()
  .transform((v, raw) => (raw === "" || raw === null || Number.isNaN(v) ? null : v))
  .nullable()
  .integer("Use whole naira.")
  .min(0, "Can't be negative.")
  .max(10_000_000_000)
  .default(null);
const optionalCount = yup
  .number()
  .transform((v, raw) => (raw === "" || raw === null || Number.isNaN(v) ? null : v))
  .nullable()
  .integer("Use a whole number.")
  .min(0, "Can't be negative.")
  .max(100_000_000)
  .default(null);
const mediaId = yup.string().uuid().nullable().default(null);

/** Homepage: impact figures, the story, and the CAC number (shown on the About page). */
export const homeSchema = yup.object({
  impact: yup
    .object(Object.fromEntries(IMPACT_FIGURES.map((f) => [f.id, optionalCount])))
    .default({}),
  story: yup.object({
    intro: yup.string().trim().max(600).default(""),
    quote: yup.string().trim().max(400).default(""),
    attribution: yup.string().trim().max(80).default(""),
    mediaId,
  }),
  cacNumber: yup
    .string()
    .trim()
    .max(30)
    .matches(/^[A-Za-z0-9 /-]*$/, "Letters, numbers, spaces, / and - only.")
    .default(""),
});
export type HomeInput = yup.InferType<typeof homeSchema>;

/**
 * What the featured story still needs before the homepage shows it, in words ([] = it's shown).
 * Mirrors the site's own rule (features/site/home/domain/home-sections.ts: intro, quote and
 * attribution filled in, and a photo that isn't a child's without consent): keep them in step.
 */
export function storyMissing(
  story: { intro: string; quote: string; attribution: string },
  photo: { showsChild: boolean; consent: string } | null,
): string[] {
  const missing: string[] = [];
  if (!story.intro.trim()) missing.push("the introduction");
  if (!story.quote.trim()) missing.push("the quote");
  if (!story.attribution.trim()) missing.push("who said it");
  if (!photo) missing.push("a photo");
  else if (photo.showsChild && photo.consent !== "granted")
    missing.push("a photo with the guardian's consent recorded");
  return missing;
}

const causeTitle = yup.string().trim().required("Give the cause a title.").max(120);
const causeLocation = yup
  .string()
  .trim()
  .required("Say where the cause is (the town), e.g. Keffi.")
  .max(60);
const causeFocusArea = yup
  .string()
  .oneOf(
    FOCUS_AREA_OPTIONS.map((o) => o.value),
    "Choose a focus area.",
  )
  .required("Choose a focus area.");

/** A new cause: its title, web address, location and focus area. It starts hidden. */
export const causeCreateSchema = yup.object({
  title: causeTitle,
  slug: yup
    .string()
    .trim()
    .required("Give the cause a web address.")
    .max(80)
    .matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single dashes."),
  location: causeLocation,
  focusArea: causeFocusArea,
});
export type CauseCreateInput = yup.InferType<typeof causeCreateSchema>;

/**
 * One cause. Its location feeds the site's location filter; the focus area decides which
 * "What we do" page lists it. Raised can't pass the goal by mistake.
 */
export const causeSchema = yup
  .object({
    title: causeTitle,
    location: causeLocation,
    focusArea: causeFocusArea,
    tag: yup.string().trim().max(40, "Keep the tag under 40 characters.").default(""),
    /** Order on the site, lowest first. */
    position: yup
      .number()
      .transform((v, raw) => (raw === "" || raw === null || Number.isNaN(v) ? 0 : v))
      .integer("Use a whole number.")
      .min(0, "Can't be negative.")
      .max(9999)
      .default(0),
    published: yup.boolean().default(false),
    summary: yup.string().trim().max(300).default(""),
    /** Paragraphs separated by a blank line. */
    description: yup.string().trim().max(5000).default(""),
    /** One per line. */
    supports: yup.string().trim().max(1500).default(""),
    status: yup
      .string()
      .oneOf(CAUSE_STATUS_OPTIONS.map((o) => o.value))
      .default(""),
    raisedNgn: optionalNaira,
    goalNgn: optionalNaira.test(
      "positive",
      "The goal must be more than ₦0.",
      (v) => v === null || v > 0,
    ),
    mediaId,
  })
  .test(
    "figures",
    "Enter both the amount raised and the goal, or neither.",
    (c) => (c.raisedNgn === null) === (c.goalNgn === null),
  )
  .test("summary", (c, ctx) =>
    !c.published || c.summary.length > 0
      ? true
      : ctx.createError({
          path: "summary",
          message: "Add a one-line summary before showing the cause on the website.",
        }),
  );
export type CauseInput = yup.InferType<typeof causeSchema>;

export const POST_KIND_OPTIONS = [
  { value: "news", label: "News" },
  { value: "story", label: "Story" },
] as const;

export const postSchema = yup.object({
  kind: yup.string().oneOf(["news", "story"]).default("news"),
  title: yup.string().trim().required("Give the post a title.").max(160),
  slug: yup
    .string()
    .trim()
    .required("Give the post a web address.")
    .max(100)
    .matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single dashes.")
    .notOneOf(["stories"], "That address is taken by the stories page."),
  category: yup.string().trim().max(40).default(""),
  excerpt: yup.string().trim().max(300).default(""),
  /** Paragraphs separated by a blank line. */
  body: yup.string().trim().max(20000).default(""),
  publishedAt: yup
    .string()
    .trim()
    .matches(/^(\d{4}-\d{2}-\d{2})?$/, "Pick a date.")
    .default(""),
  mediaId,
});
export type PostInput = yup.InferType<typeof postSchema>;

/** Why a post can't be published yet, or "". */
export function postPublishProblem(p: {
  title: string;
  excerpt: string;
  body: string;
  publishedAt: string;
}) {
  if (!p.title.trim()) return "Add a title.";
  if (!p.excerpt.trim()) return "Add a short summary (shown on the news cards).";
  if (!p.body.trim()) return "Write the article.";
  if (!p.publishedAt) return "Set the date it's published.";
  return "";
}

export const testimonialSchema = yup.object({
  quote: yup.string().trim().required("Add the quote.").max(600),
  name: yup.string().trim().required("Add who said it.").max(80),
  role: yup.string().trim().max(80).default(""),
  status: yup.string().oneOf(["draft", "published", "archived"]).default("draft"),
  sort: yup.number().integer().min(0).max(1000).default(0),
});
export type TestimonialInput = yup.InferType<typeof testimonialSchema>;

export const teamMemberSchema = yup.object({
  name: yup.string().trim().required("Add their name.").max(80),
  role: yup.string().trim().max(80).default(""),
  bio: yup.string().trim().max(4000, "Keep the biography under 4,000 characters.").default(""),
  mediaId,
  status: yup.string().oneOf(["draft", "published", "archived"]).default("draft"),
  sort: yup.number().integer().min(0).max(1000).default(0),
});
export type TeamMemberInput = yup.InferType<typeof teamMemberSchema>;

export const VISIBILITY_OPTIONS = [
  { value: "draft", label: "Hidden (draft)" },
  { value: "published", label: "On the website" },
  { value: "archived", label: "Archived" },
];
