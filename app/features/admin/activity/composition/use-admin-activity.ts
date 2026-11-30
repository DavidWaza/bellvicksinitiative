import { useActivityQueryAdapter } from "../adapters/activity-query-adapter";
import useActivityApp from "../application/use-activity-app";
import useActivityHttpAdapter from "../infrastructure/services/activity-http-adapter";

/** Composition root for the activity log. */
export default function useAdminActivity() {
  return useActivityApp({
    deps: { queryPort: useActivityQueryAdapter(useActivityHttpAdapter()) },
  });
}
