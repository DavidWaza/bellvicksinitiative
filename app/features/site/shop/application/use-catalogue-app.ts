import { readApiData } from "~/shared/response-helpers";
import { fullKit } from "../domain/gift-items";
import { productBySlug } from "../domain/shop-checkout";
import type { Catalogue } from "../domain/shop-types";
import type { CatalogueQueryPort } from "../ports/catalogue.port";

const EMPTY: Catalogue = { products: [], gifts: [], settings: { deliveryNgn: -1 } };

/** The shop's catalogue: products, gifts (with the full kit) and settings. */
export default function useCatalogueApp(options: { deps: { queryPort: CatalogueQueryPort } }) {
  const query = options.deps.queryPort.useCatalogueQuery();
  const catalogue = computed(() => readApiData(query.data.value, EMPTY));
  return {
    catalogue,
    products: computed(() => catalogue.value.products),
    gifts: computed(() => catalogue.value.gifts),
    kit: computed(() => fullKit(catalogue.value.gifts)),
    settings: computed(() => catalogue.value.settings),
    product: (slug: string) => productBySlug(catalogue.value, slug),
    /** True once real data has arrived (the bag and checkout wait for it). */
    loaded: computed(() => Boolean(query.data.value?.status)),
    isLoading: query.isLoading,
    error: query.error,
    suspense: query.suspense,
  };
}
