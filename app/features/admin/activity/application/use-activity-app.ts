import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import type { ActivityQueryPort } from "../ports/activity.port";

/** The audit trail (every admin change) and the email log, each page by page, newest first. */
export default function useActivityApp(options: {
  deps: { queryPort: ActivityQueryPort };
  changesAsk: Ref<PageAsk>;
  emailsAsk: Ref<PageAsk & { status: string }>;
}) {
  const changes = options.deps.queryPort.useChanges(options.changesAsk);
  const emails = options.deps.queryPort.useEmails(options.emailsAsk);
  return {
    entries: computed(() => changes.data.value?.entries ?? []),
    entriesTotal: computed(() => changes.data.value?.total ?? 0),
    entriesPage: computed(() => changes.data.value?.page),
    entriesLoading: changes.isLoading,
    entriesFetching: changes.isFetching,
    entriesError: changes.error,
    emails: computed(() => emails.data.value?.emails ?? []),
    emailsTotal: computed(() => emails.data.value?.total ?? 0),
    emailsPage: computed(() => emails.data.value?.page),
    emailsLoading: emails.isLoading,
    emailsFetching: emails.isFetching,
    emailsError: emails.error,
  };
}
