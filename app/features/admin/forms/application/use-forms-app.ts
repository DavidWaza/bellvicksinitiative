import type { Ref } from "vue";
import type { SubmissionStatus } from "../domain/form-status";
import type { SubmissionFilters } from "../domain/form-types";
import type { FormsQueryPort } from "../ports/forms.port";

/** Form submissions: browse and filter, change status, keep team notes. */
export default function useFormsApp(options: {
  deps: { queryPort: FormsQueryPort };
  filters: Ref<SubmissionFilters>;
}) {
  const query = options.deps.queryPort.useSubmissions(options.filters);
  const update = options.deps.queryPort.useUpdate();
  return {
    submissions: computed(() => query.data.value?.pages.flatMap((p) => p.submissions) ?? []),
    isLoading: query.isLoading,
    error: query.error,
    hasMore: computed(() => Boolean(query.hasNextPage.value)),
    loadingMore: query.isFetchingNextPage,
    loadMore: () => query.fetchNextPage(),
    saving: update.isPending,
    setStatus: (id: string, status: SubmissionStatus) =>
      update.mutateAsync({ id, change: { status } }),
    saveNotes: (id: string, notes: string) => update.mutateAsync({ id, change: { notes } }),
  };
}
