import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import type { MediaQueryPort, MediaServicePort } from "../ports/media.port";

/** Query keys owned by this slice (the content editors' photo pickers read the same API). */
const mediaKeys = {
  root: ["admin", "media"] as const,
  list: (ask: object) => ["admin", "media", "list", ask] as const,
};

export function useMediaQueryAdapter(service: MediaServicePort): MediaQueryPort {
  return {
    useMedia: (ask) =>
      useQuery({
        queryKey: computed(() => mediaKeys.list({ ...ask.value })),
        queryFn: () => service.list(ask.value),
        placeholderData: keepPreviousData,
        ...ADMIN_LIVE, // utils/admin-live.ts
      }),
    useChange: () => {
      const client = useQueryClient();
      return useMutation({
        mutationFn: (change) => service.change(change),
        onSuccess: () => client.invalidateQueries({ queryKey: mediaKeys.root }),
      });
    },
  };
}
