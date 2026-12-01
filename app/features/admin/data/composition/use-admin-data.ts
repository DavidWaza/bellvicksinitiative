import { useDataQueryAdapter } from "../adapters/data-query-adapter";
import useDataApp from "../application/use-data-app";
import useDataHttpAdapter from "../infrastructure/services/data-http-adapter";

/** Composition root for admin → Data & privacy. */
export default function useAdminData() {
  return useDataApp({ deps: { queryPort: useDataQueryAdapter(useDataHttpAdapter()) } });
}
