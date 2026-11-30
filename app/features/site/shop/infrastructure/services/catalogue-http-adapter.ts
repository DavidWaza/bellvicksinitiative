import type { Catalogue } from "../../domain/shop-types";
import type { CatalogueServicePort } from "../../ports/catalogue.port";
import type { ApiResponse } from "~/shared/api-response";

/** REAL: our server's catalogue (server/api/public/shop/catalogue.get.ts), from the database. */
export default function useCatalogueHttpAdapter(): CatalogueServicePort {
  return {
    get: () => $fetch<ApiResponse<Catalogue>>("/api/public/shop/catalogue", { timeout: 20_000 }),
  };
}
