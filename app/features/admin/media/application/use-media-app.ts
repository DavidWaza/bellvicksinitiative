import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import type { MediaInput } from "../domain/media-form";
import type { MediaQueryPort } from "../ports/media.port";

/**
 * The photo library: browse page by page, add (shrunk in the browser to ~1600px first), edit the
 * description and consent, remove photos nothing uses.
 */
export default function useMediaApp(options: {
  deps: { queryPort: MediaQueryPort; shrink: (file: Blob) => Promise<Blob> };
  ask: Ref<PageAsk & { q: string }>;
}) {
  const query = options.deps.queryPort.useMedia(options.ask);
  const change = options.deps.queryPort.useChange();
  return {
    items: computed(() => query.data.value?.items ?? []),
    total: computed(() => query.data.value?.total ?? 0),
    servedPage: computed(() => query.data.value?.page),
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    busy: change.isPending,
    add: async (file: File, input: MediaInput) =>
      change.mutateAsync({ type: "add", photo: await options.deps.shrink(file), input }),
    save: (id: string, input: MediaInput) => change.mutateAsync({ type: "save", id, input }),
    remove: (id: string) => change.mutateAsync({ type: "remove", id }),
  };
}
