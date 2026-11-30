import type { UseMutationReturnType, UseQueryReturnType } from "@tanstack/vue-query";
import type { Ref } from "vue";
import type { ProductInput, PublishStatus } from "../domain/product-form";
import type { AdminProduct, AdminProductSummary, ProductFilters } from "../domain/product-types";

/** Everything staff can do to a product, as one command (one mutation, one cache refresh rule). */
export type ProductChange =
  | { type: "create"; input: ProductInput }
  | { type: "update"; id: string; product?: ProductInput; status?: PublishStatus }
  | { type: "delete"; id: string }
  | { type: "addPhoto"; id: string; photo: Blob; alt: string }
  | { type: "arrangePhotos"; id: string; order: string[]; alts?: Record<string, string> }
  | { type: "removePhoto"; id: string; imageId: string };

/** What a change answers with: the product as it now is, or just its id (create, delete). */
export type ProductChangeResult = AdminProduct | { id: string; warning?: string };

export interface ProductsServicePort {
  list: (filters: ProductFilters) => Promise<{ products: AdminProductSummary[] }>;
  get: (id: string) => Promise<AdminProduct>;
  change: (change: ProductChange) => Promise<ProductChangeResult>;
}

export interface ProductsQueryPort {
  useProducts: (
    filters: Ref<ProductFilters>,
  ) => UseQueryReturnType<{ products: AdminProductSummary[] }, Error>;
  useProduct: (id: () => string) => UseQueryReturnType<AdminProduct, Error>;
  useChange: () => UseMutationReturnType<ProductChangeResult, Error, ProductChange, unknown>;
}
