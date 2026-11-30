import type { ActivityQueryPort } from "../ports/activity.port";

/** The audit trail (every admin action) and the latest emails, newest first. */
export default function useActivityApp(options: { deps: { queryPort: ActivityQueryPort } }) {
  const query = options.deps.queryPort.useActivity();
  return {
    entries: computed(() => query.data.value?.pages.flatMap((p) => p.entries) ?? []),
    emails: computed(() => query.data.value?.pages[0]?.emails ?? []),
    isLoading: query.isLoading,
    error: query.error,
    hasMore: computed(() => Boolean(query.hasNextPage.value)),
    loadingMore: query.isFetchingNextPage,
    loadMore: () => query.fetchNextPage(),
  };
}
