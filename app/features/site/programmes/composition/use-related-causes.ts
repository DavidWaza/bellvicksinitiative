import { useProgrammesQueryAdapter } from "../adapters/programmes-query-adapter";
import { useRelatedCausesApp } from "../application/use-related-causes-app";
import useProgrammesHttpAdapter from "../infrastructure/services/programmes-http-adapter";
import type { FocusAreaSlug } from "~/shared/site-routes";

/** A focus area's causes, prefetched on the server (the page is live: ISR). THE SWAP POINT. */
export default function useRelatedCauses(area: () => FocusAreaSlug) {
  const service = useProgrammesHttpAdapter();
  const app = useRelatedCausesApp({
    deps: { queryPort: useProgrammesQueryAdapter(service) },
    area,
  });
  onServerPrefetch(async () => {
    await app.suspense();
  });
  return app;
}
