import type { ApiResponse } from "~/shared/api-response";
import { photo } from "~/shared/photos";
import { failResponse, okResponse } from "~/shared/response-helpers";
import type { PostSummary, SiteContent, PostDetail as SharedPost } from "~/shared/site-content";
import { TODO_CONTENT } from "~/shared/todo-content";
import type { Post, PostDetail } from "../../domain/news-types";
import type { NewsServicePort } from "../../ports/news.port";

/** No photo chosen: an empty slot (never a stock face next to a story). */
const imageOf = (p: PostSummary) => p.image ?? photo(`/images/news/${p.slug}.jpg`, null, p.title);

const toPost = (p: PostSummary): Post => ({
  id: p.slug,
  slug: p.slug,
  kind: p.kind,
  title: p.title,
  excerpt: p.excerpt || TODO_CONTENT,
  category: p.category || TODO_CONTENT,
  publishedAt: p.publishedAt,
  image: imageOf(p),
});

/** REAL: published posts from GET /api/public/content; one article from /api/public/news/:slug. */
export default function useNewsServiceHttpAdapter(): NewsServicePort {
  return {
    getPosts: async (kind) => {
      const res = await $fetch<ApiResponse<SiteContent>>("/api/public/content", {
        timeout: 20_000,
      });
      if (!res?.status) return failResponse([], res?.message ?? "");
      return okResponse(res.data.posts.filter((p) => p.kind === kind).map(toPost));
    },
    getPost: async (slug) => {
      const res = await $fetch<ApiResponse<SharedPost | null>>(
        `/api/public/news/${encodeURIComponent(slug)}`,
        {
          timeout: 20_000,
        },
      ).catch(() => null);
      if (!res?.status || !res.data) return okResponse(null);
      return okResponse<PostDetail>({ ...res.data, id: res.data.slug, image: imageOf(res.data) });
    },
  };
}
