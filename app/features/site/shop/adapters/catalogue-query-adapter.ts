import { useQuery } from "@tanstack/vue-query";
import { catalogueQueryKeys } from "../infrastructure/catalogue-query-keys";
import type { CatalogueQueryPort, CatalogueServicePort } from "../ports/catalogue.port";

export function useCatalogueQueryAdapter(service: CatalogueServicePort): CatalogueQueryPort {
  return {
    useCatalogueQuery: () =>
      useQuery({
        queryKey: catalogueQueryKeys.all(),
        queryFn: () => service.get(),
        // Stock and prices change: a page loaded from the CDN refreshes its copy after mount.
        staleTime: 30_000,
      }),
  };
}
