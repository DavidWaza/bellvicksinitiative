import { useQuery } from "@tanstack/vue-query";
import type { OverviewQueryPort, OverviewServicePort } from "../ports/overview.port";

/** Query key owned by this slice. */
const overviewKey = ["admin", "overview"] as const;

export function useOverviewQueryAdapter(service: OverviewServicePort): OverviewQueryPort {
  return {
    useOverview: () =>
      useQuery({ queryKey: overviewKey, queryFn: () => service.get(), staleTime: 30_000 }),
  };
}
