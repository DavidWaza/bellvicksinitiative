import type { Ref } from "vue";
import { useProductsQueryAdapter } from "../adapters/products-query-adapter";
import { useProductEditorApp, useProductListApp } from "../application/use-products-app";
import type { ProductFilters } from "../domain/product-types";
import useProductsHttpAdapter from "../infrastructure/services/products-http-adapter";

const deps = () => ({ queryPort: useProductsQueryAdapter(useProductsHttpAdapter()) });

/** Composition root: the admin's products list. */
export default function useAdminProducts(filters: Ref<ProductFilters>) {
  return useProductListApp({ deps: deps(), filters });
}

/** Composition root: one product in the editor ("" = a new product). */
export function useAdminProduct(id: () => string) {
  return useProductEditorApp({
    deps: { ...deps(), shrink: (file) => shrinkPhotoForUpload(file) },
    id,
  });
}
