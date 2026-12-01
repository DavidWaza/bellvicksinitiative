import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import type { ContentQueryPort, ContentServicePort } from "../ports/content.port";

/** Query keys owned by this slice, all under one root (a save refreshes every content screen). */
const contentKeys = {
  root: ["admin", "content"] as const,
  home: ["admin", "content", "home"] as const,
  causes: ["admin", "content", "causes"] as const,
  posts: (ask: object) => ["admin", "content", "posts", ask] as const,
  post: (id: string) => ["admin", "content", "post", id] as const,
  people: (kind: string) => ["admin", "content", "people", kind] as const,
};

export function useContentQueryAdapter(service: ContentServicePort): ContentQueryPort {
  return {
    useHome: () =>
      useQuery({ queryKey: contentKeys.home, queryFn: () => service.home(), staleTime: 10_000 }),
    useCauses: () =>
      useQuery({
        queryKey: contentKeys.causes,
        queryFn: () => service.causes(),
        staleTime: 10_000,
      }),
    usePosts: (ask) =>
      useQuery({
        queryKey: computed(() => contentKeys.posts({ ...ask.value })),
        queryFn: () => service.posts(ask.value),
        placeholderData: keepPreviousData,
        staleTime: 15_000,
      }),
    usePost: (id) =>
      useQuery({
        queryKey: computed(() => contentKeys.post(id())),
        queryFn: () => service.post(id()),
        enabled: computed(() => Boolean(id())),
        staleTime: 10_000,
      }),
    usePeople: (kind) =>
      useQuery({
        queryKey: contentKeys.people(kind),
        queryFn: () => service.people(kind),
        staleTime: 10_000,
      }),
    useChange: () => {
      const client = useQueryClient();
      return useMutation({
        mutationFn: (change) => service.change(change),
        onSuccess: (result, change) => {
          if (change.type === "updatePost" && result.slug)
            client.setQueryData(contentKeys.post(change.id), result);
          void client.invalidateQueries({ queryKey: contentKeys.root });
        },
      });
    },
  };
}
