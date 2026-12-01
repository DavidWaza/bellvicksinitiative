import { useAboutQueryAdapter } from "../adapters/about-query-adapter";
import useAboutApp from "../application/use-about-app";
import useAboutServiceHttpAdapter from "../infrastructure/services/about-service-http-adapter";

/** Composition root (THE SWAP POINT): the About page's team and CAC number, prefetched on the server. */
export default function useAbout() {
  const app = useAboutApp({
    deps: { queryPort: useAboutQueryAdapter(useAboutServiceHttpAdapter()) },
    showPlaceholders: useShowPlaceholders(),
  });
  onServerPrefetch(async () => {
    await app.suspense();
  });
  return app;
}
