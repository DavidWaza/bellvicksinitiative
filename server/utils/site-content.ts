import {
  BUILT_IN_CAUSES,
  isFocusArea,
  type CauseStatusValue,
  type PublicCause,
} from "../../app/shared/causes";
import type { ImageSlot } from "../../app/shared/image";
import {
  IMPACT_FIGURES,
  toParagraphs,
  type PostDetail,
  type PostSummary,
  type SiteContent,
} from "../../app/shared/site-content";

/**
 * The site's content from the database (app/shared/site-content.ts describes it).
 *   readSiteContent()   as it is now (the admin's previews).
 *   publicContent()     cached 30 s: GET /api/public/content, behind the CDN.
 *   readPost(slug)      one published article with its text.
 * Published items only. Without the database (or if it can't be read) everything is empty, so
 * pages show nothing invented; only the causes fall back to the built-in four (shared/causes.ts).
 */
export const SITE_MEDIA_BUCKET = "site-media";

interface MediaRow {
  id: string;
  storage_path: string;
  alt: string;
  shows_child: boolean;
  consent: string;
  credit: string;
}

/** The public address of a library photo. */
export function siteMediaUrl(path: string): string {
  const base = String(useRuntimeConfig().supabaseUrl).replace(/\/+$/, "");
  return `${base}/storage/v1/object/public/${SITE_MEDIA_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/** A library photo as the site shows it. A child's photo is "pending" until consent is granted. */
function mediaSlot(m: MediaRow | null | undefined): ImageSlot | null {
  if (!m) return null;
  const url = siteMediaUrl(m.storage_path);
  return {
    slot: url,
    src: url,
    alt: m.alt,
    consent: m.shows_child ? (m.consent === "granted" ? "granted" : "pending") : "not-required",
    source: "bellvicks",
  };
}

const MEDIA = "id, storage_path, alt, shows_child, consent, credit";
const EMPTY = (): SiteContent => ({
  impact: Object.fromEntries(IMPACT_FIGURES.map((f) => [f.id, null])),
  story: { intro: null, quote: null, attribution: null, image: null },
  causes: BUILT_IN_CAUSES,
  posts: [],
  testimonials: [],
  team: [],
  cacNumber: null,
});
const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const STATUSES: CauseStatusValue[] = ["active", "closing_soon", "funded", "upcoming"];

interface CauseRow {
  slug: string;
  title: string;
  location: string;
  focus_area: string;
  tag: string;
  summary: string;
  description: string;
  supports: string[];
  status: string | null;
  raised_kobo: number | null;
  goal_kobo: number | null;
  media: MediaRow | null;
}

function toCause(c: CauseRow): PublicCause {
  return {
    slug: c.slug,
    title: c.title,
    location: c.location.trim(),
    focusArea: isFocusArea(c.focus_area) ? c.focus_area : "education",
    tag: text(c.tag),
    summary: c.summary,
    description: toParagraphs(c.description),
    supports: c.supports.map((s) => s.trim()).filter(Boolean),
    status: STATUSES.includes(c.status as CauseStatusValue) ? (c.status as CauseStatusValue) : null,
    raised: c.raised_kobo === null ? null : c.raised_kobo / 100,
    goal: c.goal_kobo === null ? null : c.goal_kobo / 100,
    image: mediaSlot(c.media),
  };
}

function toPost(p: {
  slug: string;
  kind: string;
  title: string;
  category: string;
  excerpt: string;
  published_at: string | null;
  media: MediaRow | null;
}): PostSummary {
  return {
    slug: p.slug,
    kind: p.kind === "story" ? "story" : "news",
    title: p.title,
    category: p.category,
    excerpt: p.excerpt,
    publishedAt: p.published_at ?? "",
    image: mediaSlot(p.media),
  };
}

async function readSiteContent(): Promise<SiteContent> {
  if (!dbEnabled()) return EMPTY();
  const db = serviceClient();
  const [blocks, causes, posts, testimonials, team] = await Promise.all([
    db.from("content_blocks").select("key, value"),
    db
      .from("cause_content")
      .select(
        `slug, title, location, focus_area, tag, summary, description, supports, status, raised_kobo, goal_kobo, media:media_id(${MEDIA})`,
      )
      .eq("published", true)
      .order("position")
      .order("created_at")
      .limit(100),
    db
      .from("news_posts")
      .select(`slug, kind, title, category, excerpt, published_at, media:media_id(${MEDIA})`)
      .eq("status", "published")
      .not("published_at", "is", null)
      .order("published_at", { ascending: false })
      .limit(60),
    db
      .from("testimonials")
      .select("id, quote, name, role")
      .eq("status", "published")
      .order("sort")
      .limit(12),
    db
      .from("team_members")
      .select(`id, name, role, bio, media:media_id(${MEDIA})`)
      .eq("status", "published")
      .order("sort")
      .limit(40),
  ]);
  for (const r of [blocks, causes, posts, testimonials, team]) if (r.error) throw r.error;

  const content = EMPTY();
  const block = (key: string) =>
    (blocks.data ?? []).find((b) => b.key === key)?.value as Record<string, unknown> | undefined;

  const impact = block("home.impact") ?? {};
  for (const f of IMPACT_FIGURES) {
    const n = Number(impact[f.id]);
    content.impact[f.id] =
      impact[f.id] !== null && impact[f.id] !== undefined && Number.isFinite(n) && n >= 0
        ? n
        : null;
  }

  const story = block("home.story") ?? {};
  let storyImage: ImageSlot | null = null;
  if (typeof story.mediaId === "string") {
    const { data: m } = await db.from("media").select(MEDIA).eq("id", story.mediaId).maybeSingle();
    storyImage = mediaSlot(m);
  }
  content.story = {
    intro: text(story.intro),
    quote: text(story.quote),
    attribution: text(story.attribution),
    image: storyImage,
  };
  content.cacNumber = text(block("org.cac_number")?.number);

  content.causes = ((causes.data ?? []) as unknown as CauseRow[]).map(toCause);
  content.posts = ((posts.data ?? []) as unknown as Parameters<typeof toPost>[0][]).map(toPost);
  content.testimonials = (testimonials.data ?? []).map((t) => ({
    id: t.id,
    quote: t.quote,
    name: t.name,
    role: t.role,
  }));
  content.team = (
    (team.data ?? []) as unknown as {
      id: string;
      name: string;
      role: string;
      bio: string;
      media: MediaRow | null;
    }[]
  ).map((m) => ({
    id: m.id,
    name: m.name,
    role: m.role,
    bio: m.bio,
    image: mediaSlot(m.media),
  }));
  return content;
}

const cachedContent = defineCachedFunction(readSiteContent, {
  name: "site-content",
  maxAge: 30,
  swr: true,
  getKey: () => "all",
});

/** For pages: cached content, or (database unreachable) empty content, logged. */
export async function publicContent(): Promise<SiteContent> {
  try {
    return await cachedContent();
  } catch (e) {
    // oxlint-disable-next-line no-console
    console.error("[site content]", e);
    return EMPTY();
  }
}

/** One published article, or null. */
export async function readPost(slug: string): Promise<PostDetail | null> {
  if (!dbEnabled() || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null;
  const { data } = await serviceClient()
    .from("news_posts")
    .select(`slug, kind, title, category, excerpt, body, published_at, media:media_id(${MEDIA})`)
    .eq("slug", slug)
    .eq("status", "published")
    .not("published_at", "is", null)
    .maybeSingle();
  if (!data) return null;
  const row = data as unknown as Parameters<typeof toPost>[0] & { body: string };
  return { ...toPost(row), body: toParagraphs(row.body) };
}
