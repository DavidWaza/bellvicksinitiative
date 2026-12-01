import { computed } from "vue";
import { readApiData } from "~/shared/response-helpers";
import { isPublishable, type Post, type PostDetail, type PostKind } from "../domain/news-types";
import type { NewsQueryPort } from "../ports/news.port";

/** hasRealContent lives here: production lists only publishable posts; dev shows placeholders. */
export default function useNewsApp(options: {
  deps: { queryPort: NewsQueryPort };
  kind: PostKind;
  showPlaceholders: boolean;
}) {
  const query = options.deps.queryPort.usePostsQuery({ kind: () => options.kind });
  const all = computed<Post[]>(() => readApiData(query.data.value, [] as Post[]));
  const posts = computed(() =>
    options.showPlaceholders ? all.value : all.value.filter(isPublishable),
  );
  return {
    posts,
    hasPosts: computed(() => posts.value.length > 0),
    isLoading: query.isLoading,
    suspense: query.suspense,
  };
}

/** One article. `post` is null when it doesn't exist or isn't published (the page 404s). */
export function usePostApp(options: { deps: { queryPort: NewsQueryPort }; slug: () => string }) {
  const query = options.deps.queryPort.usePostQuery({ slug: options.slug });
  return {
    post: computed<PostDetail | null>(() => readApiData(query.data.value, null)),
    isLoading: query.isLoading,
    suspense: query.suspense,
  };
}
