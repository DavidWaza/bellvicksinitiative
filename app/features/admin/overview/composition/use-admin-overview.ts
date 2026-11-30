import { useOverviewQueryAdapter } from "../adapters/overview-query-adapter";
import useOverviewApp from "../application/use-overview-app";
import useOverviewHttpAdapter from "../infrastructure/services/overview-http-adapter";

/** Composition root for the admin overview. */
export default function useAdminOverview() {
  return useOverviewApp({
    deps: { queryPort: useOverviewQueryAdapter(useOverviewHttpAdapter()) },
  });
}
