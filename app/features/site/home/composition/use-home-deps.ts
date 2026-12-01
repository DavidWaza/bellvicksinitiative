import { useHomeMutationAdapter, useHomeQueryAdapter } from "../adapters/home-query-adapter";
import useHomeServiceHttpAdapter from "../infrastructure/services/home-service-http-adapter";
import type { HomeDeps } from "../ports/home-query.port";

/** THE SWAP POINT: the only place adapters are named. Content comes from the admin (Phase 6). */
export default function useHomeDeps(): HomeDeps {
  const service = useHomeServiceHttpAdapter();
  return {
    queryPort: useHomeQueryAdapter(service),
    mutationPort: useHomeMutationAdapter(service),
  };
}
