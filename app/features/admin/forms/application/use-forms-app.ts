import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import type { SubmissionStatus } from "../domain/form-status";
import type { SubmissionFilters } from "../domain/form-types";
import type { FormsQueryPort } from "../ports/forms.port";

/** Form submissions: browse and filter, change status, keep team notes. */
export default function useFormsApp(options: {
  deps: { queryPort: FormsQueryPort };
  ask: Ref<SubmissionFilters & PageAsk>;
}) {
  const query = options.deps.queryPort.useSubmissions(options.ask);
  const update = options.deps.queryPort.useUpdate();
  return {
    submissions: computed(() => query.data.value?.submissions ?? []),
    total: computed(() => query.data.value?.total ?? 0),
    servedPage: computed(() => query.data.value?.page),
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    saving: update.isPending,
    setStatus: (id: string, status: SubmissionStatus) =>
      update.mutateAsync({ id, change: { status } }),
    saveNotes: (id: string, notes: string) => update.mutateAsync({ id, change: { notes } }),
  };
}
