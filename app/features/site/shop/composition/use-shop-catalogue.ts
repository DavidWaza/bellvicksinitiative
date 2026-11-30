import { useCatalogueQueryAdapter } from "../adapters/catalogue-query-adapter";
import useCatalogueApp from "../application/use-catalogue-app";
import useCatalogueHttpAdapter from "../infrastructure/services/catalogue-http-adapter";

/** Composition root: the shop catalogue, prefetched on the server so the payload hydrates. */
export default function useShopCatalogue() {
  const app = useCatalogueApp({
    deps: { queryPort: useCatalogueQueryAdapter(useCatalogueHttpAdapter()) },
  });
  onServerPrefetch(async () => {
    await app.suspense();
  });
  return app;
}
