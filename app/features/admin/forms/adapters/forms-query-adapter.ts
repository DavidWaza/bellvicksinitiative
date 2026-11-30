import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import type { FormsQueryPort, FormsServicePort } from "../ports/forms.port";

/** Query keys owned by this slice. */
const formKeys = {
  root: ["admin", "forms"] as const,
  list: (filters: object) => ["admin", "forms", "list", filters] as const,
};

export function useFormsQueryAdapter(service: FormsServicePort): FormsQueryPort {
  return {
    useSubmissions: (ask) =>
      useQuery({
        queryKey: computed(() => formKeys.list({ ...ask.value })),
        queryFn: () => service.list(ask.value),
        placeholderData: keepPreviousData,
        staleTime: 30_000,
      }),
    useUpdate: () => {
      const client = useQueryClient();
      return useMutation({
        mutationFn: ({ id, change }) => service.update(id, change),
        onSuccess: () => client.invalidateQueries({ queryKey: formKeys.root }),
      });
    },
  };
}
