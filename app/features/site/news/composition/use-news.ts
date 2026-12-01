import { useNewsQueryAdapter } from "../adapters/news-query-adapter";
import useNewsApp, { usePostApp } from "../application/use-news-app";
import type { PostKind } from "../domain/news-types";
import useNewsServiceHttpAdapter from "../infrastructure/services/news-service-http-adapter";

const deps = () => ({ queryPort: useNewsQueryAdapter(useNewsServiceHttpAdapter()) });

/** THE SWAP POINT is `deps` above (posts come from the admin, Phase 6). Prefetched on the server. */
export default function useNews(kind: PostKind) {
  const app = useNewsApp({ deps: deps(), kind, showPlaceholders: useShowPlaceholders() });
  onServerPrefetch(async () => {
    await app.suspense();
  });
  return app;
}

/** One article, prefetched on the server. */
export function usePost(slug: () => string) {
  const app = usePostApp({ deps: deps(), slug });
  onServerPrefetch(async () => {
    await app.suspense();
  });
  return app;
}
