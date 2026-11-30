import { useInfiniteQuery } from "@tanstack/vue-query";
import type { ActivityQueryPort, ActivityServicePort } from "../ports/activity.port";

export function useActivityQueryAdapter(service: ActivityServicePort): ActivityQueryPort {
  return {
    useActivity: () =>
      useInfiniteQuery({
        queryKey: ["admin", "activity"],
        queryFn: ({ pageParam }) => service.list(pageParam),
        initialPageParam: null as string | null,
        getNextPageParam: (last) => last.nextBefore,
        staleTime: 15_000,
      }),
  };
}
