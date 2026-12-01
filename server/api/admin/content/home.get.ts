import { CONTENT_EDITORS } from "../../../../app/features/admin/content/domain/content-forms";
import type { AdminHome } from "../../../../app/features/admin/content/domain/content-types";
import { IMPACT_FIGURES } from "../../../../app/shared/site-content";

/** GET /api/admin/content/home — impact figures, the homepage story and the CAC number. */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, CONTENT_EDITORS);
  const { data, error } = await staff.db.from("content_blocks").select("key, value, updated_at");
  if (error) return apiFail("We couldn't load the homepage content just now.");
  const get = (key: string) => data.find((b) => b.key === key);
  const impact = (get("home.impact")?.value ?? {}) as Record<string, unknown>;
  const story = (get("home.story")?.value ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const mediaId = typeof story.mediaId === "string" ? story.mediaId : null;
  const home: AdminHome = {
    impact: Object.fromEntries(
      IMPACT_FIGURES.map((f) => [
        f.id,
        typeof impact[f.id] === "number" ? (impact[f.id] as number) : null,
      ]),
    ),
    story: {
      intro: str(story.intro),
      quote: str(story.quote),
      attribution: str(story.attribution),
      mediaId,
      media: await findMedia(staff.db, mediaId),
    },
    cacNumber: str((get("org.cac_number")?.value as Record<string, unknown> | undefined)?.number),
    updatedAt:
      data
        .map((b) => b.updated_at)
        .sort()
        .pop() ?? null,
  };
  return adminOk(home);
});
