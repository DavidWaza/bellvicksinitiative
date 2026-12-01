import { useQuery } from "@tanstack/vue-query";
import type { DonateQueryPort, DonateServicePort } from "../ports/donate.port";

export const donateQueryKeys = { causes: ["donate", "causes"] as const };

export function useDonateQueryAdapter(service: DonateServicePort): DonateQueryPort {
  return {
    useCausesQuery: () =>
      useQuery({
        queryKey: donateQueryKeys.causes,
        queryFn: () => service.getCauses(),
        staleTime: 60_000,
      }),
  };
}
