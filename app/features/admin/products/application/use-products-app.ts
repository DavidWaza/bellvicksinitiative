import type { Ref } from "vue";
import { MAX_PRODUCT_PHOTOS, type ProductInput, type PublishStatus } from "../domain/product-form";
import type { PageAsk } from "~/shared/paging";
import type { ProductFilters } from "../domain/product-types";
import type { ProductsQueryPort } from "../ports/products.port";

/** The products list, filtered. */
export function useProductListApp(options: {
  deps: { queryPort: ProductsQueryPort };
  ask: Ref<ProductFilters & PageAsk>;
}) {
  const query = options.deps.queryPort.useProducts(options.ask);
  return {
    products: computed(() => query.data.value?.products ?? []),
    total: computed(() => query.data.value?.total ?? 0),
    servedPage: computed(() => query.data.value?.page),
    isFetching: query.isFetching,
    isLoading: query.isLoading,
    error: query.error,
  };
}

/**
 * One product in the editor: create, save, publish, photos. Photos are shrunk in the browser
 * (~1600px JPEG) before upload, so they stay well under the server's request limit.
 */
export function useProductEditorApp(options: {
  deps: { queryPort: ProductsQueryPort; shrink: (file: Blob) => Promise<Blob> };
  id: () => string;
}) {
  const query = options.deps.queryPort.useProduct(options.id);
  const change = options.deps.queryPort.useChange();
  const run = change.mutateAsync;
  const id = options.id;

  async function addPhotos(files: File[], alt: string) {
    const room = MAX_PRODUCT_PHOTOS - (query.data.value?.images.length ?? 0);
    const failed: string[] = [];
    for (const file of files.slice(0, Math.max(0, room))) {
      try {
        await run({ type: "addPhoto", id: id(), photo: await options.deps.shrink(file), alt });
      } catch (e) {
        failed.push(`${file.name}: ${e instanceof Error ? e.message : "couldn't upload"}`);
      }
    }
    return { failed, skipped: Math.max(0, files.length - room) };
  }

  /** Moves a photo one place earlier (-1) or later (+1). The first photo is the main one. */
  async function movePhoto(imageId: string, by: -1 | 1) {
    const order = (query.data.value?.images ?? []).map((i) => i.id);
    const from = order.indexOf(imageId);
    const to = from + by;
    if (from < 0 || to < 0 || to >= order.length) return;
    [order[from], order[to]] = [order[to]!, order[from]!];
    await run({ type: "arrangePhotos", id: id(), order });
  }

  return {
    product: query.data,
    isLoading: query.isLoading,
    error: query.error,
    busy: change.isPending,
    create: async (input: ProductInput) => {
      const result = await run({ type: "create", input });
      return { id: result.id, warning: "warning" in result ? (result.warning ?? "") : "" };
    },
    save: (input: ProductInput) => run({ type: "update", id: id(), product: input }),
    setStatus: (status: PublishStatus) => run({ type: "update", id: id(), status }),
    remove: () => run({ type: "delete", id: id() }),
    addPhotos,
    movePhoto,
    saveAlts: (alts: Record<string, string>) =>
      run({
        type: "arrangePhotos",
        id: id(),
        order: (query.data.value?.images ?? []).map((i) => i.id),
        alts,
      }),
    removePhoto: (imageId: string) => run({ type: "removePhoto", id: id(), imageId }),
  };
}
