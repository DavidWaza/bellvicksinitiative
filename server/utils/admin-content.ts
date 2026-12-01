import type { MediaRef } from "../../app/features/admin/content/domain/content-types";

/**
 * Helpers for server/api/admin/content/* and server/api/admin/media/*. Queries run AS the staff
 * member (`db` from requireStaff), so the database's own rules apply too.
 */
export const MEDIA_FIELDS = "id, storage_path, alt, shows_child, consent";

interface MediaRow {
  id: string;
  storage_path: string;
  alt: string;
  shows_child: boolean;
  consent: string;
}

/** A library photo for the editors: preview address and whether the site may show it. */
export function mediaRef(m: MediaRow | null | undefined): MediaRef | null {
  if (!m) return null;
  return {
    id: m.id,
    url: siteMediaUrl(m.storage_path),
    alt: m.alt,
    showsChild: m.shows_child,
    consent: m.consent === "granted" || m.consent === "not_required" ? m.consent : "pending",
  };
}

/** A photo by id (null when it doesn't exist): checks a chosen photo is really in the library. */
export async function findMedia(db: Db, id: string | null | undefined): Promise<MediaRef | null> {
  if (!id) return null;
  const { data } = await db.from("media").select(MEDIA_FIELDS).eq("id", id).maybeSingle();
  return mediaRef(data);
}

/** Where a photo is used, in words ("the Keffi books cause", "post: …"). Empty = unused. */
export async function mediaUsedBy(db: Db, id: string): Promise<string[]> {
  const [causes, posts, team, story] = await Promise.all([
    db.from("cause_content").select("slug").eq("media_id", id),
    db.from("news_posts").select("title").eq("media_id", id),
    db.from("team_members").select("name").eq("media_id", id),
    db.from("content_blocks").select("value").eq("key", "home.story").maybeSingle(),
  ]);
  return [
    ...(causes.data ?? []).map((c) => `the ${c.slug} cause`),
    ...(posts.data ?? []).map((p) => `the post “${p.title}”`),
    ...(team.data ?? []).map((m) => `${m.name} (team)`),
    ...((story.data?.value as { mediaId?: string } | null)?.mediaId === id
      ? ["the homepage story"]
      : []),
  ];
}
