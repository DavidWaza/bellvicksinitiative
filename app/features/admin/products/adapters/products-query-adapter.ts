import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import type { ProductsQueryPort, ProductsServicePort } from "../ports/products.port";

/** Query keys owned by this slice. */
const productKeys = {
  root: ["admin", "products"] as const,
  list: (filters: object) => ["admin", "products", "list", filters] as const,
  detail: (id: string) => ["admin", "products", "detail", id] as const,
};

export function useProductsQueryAdapter(service: ProductsServicePort): ProductsQueryPort {
  return {
    useProducts: (ask) =>
      useQuery({
        queryKey: computed(() => productKeys.list({ ...ask.value })),
        queryFn: () => service.list(ask.value),
        placeholderData: keepPreviousData,
        ...ADMIN_LIVE, // utils/admin-live.ts
      }),
    useProduct: (id) =>
      useQuery({
        queryKey: computed(() => productKeys.detail(id())),
        queryFn: () => service.get(id()),
        enabled: computed(() => Boolean(id())),
        ...ADMIN_FRESH, // utils/admin-live.ts
      }),
    useChange: () => {
      const client = useQueryClient();
      return useMutation({
        mutationFn: (change) => service.change(change),
        onSuccess: (result, change) => {
          // The editor shows the product the server sent back, then lists refresh.
          if ("slug" in result) client.setQueryData(productKeys.detail(result.id), result);
          else if (change.type === "delete")
            client.removeQueries({ queryKey: productKeys.detail(change.id) });
          void client.invalidateQueries({ queryKey: [...productKeys.root, "list"] });
        },
      });
    },
  };
}
