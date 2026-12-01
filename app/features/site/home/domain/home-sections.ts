import { isReal } from "~/shared/todo-content";
import type { HomeContent } from "./home-types";

/**
 * `hasRealContent` per section. Sections that would otherwise show placeholders are hidden here, in
 * one place — never with scattered `v-if`s in templates. `showPlaceholders` (development with
 * NUXT_PUBLIC_SHOW_PLACEHOLDERS=1 only) keeps them visible with their dashed "content needed" slots.
 */
// The admin explains this story rule to staff (admin/content/domain/content-forms.ts,
// storyMissing): keep them in step.
export function resolveHomeVisibility(content: HomeContent | undefined, showPlaceholders: boolean) {
  const has = {
    impact: content?.impact.some((s) => isReal(s.value)) ?? false,
    story:
      content !== undefined &&
      isReal(content.story.intro) &&
      isReal(content.story.quote) &&
      isReal(content.story.attribution) &&
      content.story.image.consent !== "pending",
    testimonials: content?.testimonials.some((t) => isReal(t.quote) && isReal(t.name)) ?? false,
  };

  return {
    // Causes are real records or nothing: no placeholder to show, so no causes = no section.
    causes: (content?.causes.length ?? 0) > 0,
    impact: showPlaceholders || has.impact,
    story: showPlaceholders || has.story,
    // Real posts or nothing: until a post is published the section isn't there at all.
    news: (content?.news.length ?? 0) > 0,
    testimonials: showPlaceholders || has.testimonials,
  };
}

export type HomeVisibility = ReturnType<typeof resolveHomeVisibility>;
