import type { UseQueryReturnType } from "@tanstack/vue-query";
import type { ApiResponse } from "~/shared/api-response";
import type { Catalogue } from "../domain/shop-types";

export interface CatalogueServicePort {
  /** Published products, active gift items and the delivery fee. */
  get: () => Promise<ApiResponse<Catalogue>>;
}

export interface CatalogueQueryPort {
  useCatalogueQuery: () => UseQueryReturnType<ApiResponse<Catalogue>, Error>;
}
