import { useCausesQueryAdapter } from "../adapters/causes-query-adapter";
import useCausesServiceHttpAdapter from "../infrastructure/services/causes-service-http-adapter";
import type { CausesQueryPort } from "../ports/causes.port";

/** THE SWAP POINT: causes come from the admin (Phase 6). */
export default function useCausesDeps(): { queryPort: CausesQueryPort } {
  return { queryPort: useCausesQueryAdapter(useCausesServiceHttpAdapter()) };
}
