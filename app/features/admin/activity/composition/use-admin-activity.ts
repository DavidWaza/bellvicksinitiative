import type { Ref } from "vue";
import { useActivityQueryAdapter } from "../adapters/activity-query-adapter";
import useActivityApp from "../application/use-activity-app";
import useActivityHttpAdapter from "../infrastructure/services/activity-http-adapter";
import type { PageAsk } from "~/shared/paging";

/** Composition root for the activity log. */
export default function useAdminActivity(
  changesAsk: Ref<PageAsk>,
  emailsAsk: Ref<PageAsk & { status: string }>,
) {
  return useActivityApp({
    deps: { queryPort: useActivityQueryAdapter(useActivityHttpAdapter()) },
    changesAsk,
    emailsAsk,
  });
}
