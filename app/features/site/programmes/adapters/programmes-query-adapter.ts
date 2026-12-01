import { useQuery } from "@tanstack/vue-query";
import type { ProgrammesQueryPort, ProgrammesServicePort } from "../ports/programmes.port";

export const programmesQueryKeys = {
  relatedCauses: (area: string) => ["programmes", "related-causes", area] as const,
};

export function useProgrammesQueryAdapter(service: ProgrammesServicePort): ProgrammesQueryPort {
  return {
    useRelatedCausesQuery: (area) => {
      const slug = computed(() => area());
      return useQuery({
        queryKey: computed(() => programmesQueryKeys.relatedCauses(slug.value)),
        queryFn: () => service.getRelatedCauses(slug.value),
      });
    },
  };
}
