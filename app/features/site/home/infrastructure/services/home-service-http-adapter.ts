import type { ApiResponse } from "~/shared/api-response";
import { causeImage } from "~/shared/causes";
import { postForm } from "~/shared/form-post";
import { photo } from "~/shared/photos";
import { okResponse } from "~/shared/response-helpers";
import { newsPostPath } from "~/shared/site-routes";
import type { SiteContent } from "~/shared/site-content";
import { TODO_CONTENT } from "~/shared/todo-content";
import type { HomeContent } from "../../domain/home-types";
import type { HomeServicePort } from "../../ports/home-service.port";
import { HOME_COPY } from "../home-copy";

/**
 * REAL: the homepage's fixed copy (home-copy.ts) filled in with what staff entered in the admin
 * (GET /api/public/content): impact figures, the first four causes, the story, the
 * three latest posts and up to three testimonials. Anything not filled in stays TODO_CONTENT.
 * The volunteer sign-up is emailed by our server (server/api/forms/[form].post.ts).
 */
function fillHome(c: SiteContent): HomeContent {
  return {
    ...HOME_COPY,
    impact: HOME_COPY.impact.map((s) => ({ ...s, value: c.impact[s.id] ?? TODO_CONTENT })),
    // The first four published causes, in the order staff set.
    causes: c.causes.slice(0, 4).map((cause) => ({
      id: cause.slug,
      title: cause.title,
      location: cause.location,
      summary: cause.summary,
      tag: cause.tag ?? undefined,
      status: cause.status ?? TODO_CONTENT,
      raised: cause.raised ?? TODO_CONTENT,
      goal: cause.goal ?? TODO_CONTENT,
      currency: "NGN",
      image: causeImage(cause),
    })),
    story: {
      ...HOME_COPY.story,
      intro: c.story.intro ?? TODO_CONTENT,
      quote: c.story.quote ?? TODO_CONTENT,
      attribution: c.story.attribution ?? TODO_CONTENT,
      image: c.story.image ?? HOME_COPY.story.image,
    },
    news: c.posts.slice(0, 3).map((p) => ({
      id: p.slug,
      title: p.title,
      category: p.category,
      excerpt: p.excerpt,
      publishedAt: p.publishedAt,
      image: p.image ?? photo(`/images/news/${p.slug}.jpg`, null, p.title),
      href: newsPostPath(p.slug),
    })),
    testimonials: c.testimonials.length ? c.testimonials.slice(0, 3) : HOME_COPY.testimonials,
  };
}

export default function useHomeServiceHttpAdapter(): HomeServicePort {
  return {
    getHomeContent: async () => {
      const res = await $fetch<ApiResponse<SiteContent>>("/api/public/content", {
        timeout: 20_000,
      });
      if (!res?.status) return { status: false, data: HOME_COPY, message: res?.message ?? "" };
      return okResponse(fillHome(res.data));
    },
    submitVolunteerInterest: (input) => postForm("/api/forms/interest", { ...input }),
  };
}
