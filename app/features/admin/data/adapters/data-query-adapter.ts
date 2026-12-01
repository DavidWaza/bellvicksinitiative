import { useMutation, useQueryClient } from "@tanstack/vue-query";
import type { DataQueryPort, DataServicePort } from "../ports/data.port";

/** A lookup is a deliberate action (it's logged), so it's a mutation, not a cached query. */
export function useDataQueryAdapter(service: DataServicePort): DataQueryPort {
  return {
    useLookup: () => useMutation({ mutationFn: (email) => service.lookup(email) }),
    useErase: () => {
      const client = useQueryClient();
      return useMutation({
        mutationFn: ({ email, confirm }) => service.erase(email, confirm),
        // Orders, forms, donations… have changed: every admin list refreshes.
        onSuccess: () => client.invalidateQueries({ queryKey: ["admin"] }),
      });
    },
  };
}
