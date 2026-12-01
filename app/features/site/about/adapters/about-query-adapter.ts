import { useQuery } from "@tanstack/vue-query";
import { aboutQueryKeys } from "../infrastructure/about-query-keys";
import type { AboutQueryPort, AboutServicePort } from "../ports/about.port";

export function useAboutQueryAdapter(service: AboutServicePort): AboutQueryPort {
  return {
    useAboutQuery: () =>
      useQuery({
        queryKey: aboutQueryKeys.live(),
        queryFn: () => service.get(),
        staleTime: 30_000,
      }),
  };
}
