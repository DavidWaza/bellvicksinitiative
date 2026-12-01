import type { ApiResponse } from "~/shared/api-response";
import { okResponse } from "~/shared/response-helpers";
import type { SiteContent } from "~/shared/site-content";
import type { ProgrammesServicePort } from "../../ports/programmes.port";

/** REAL: a focus area's published causes, from GET /api/public/content. */
export default function useProgrammesHttpAdapter(): ProgrammesServicePort {
  return {
    getRelatedCauses: async (area) => {
      const res = await $fetch<ApiResponse<SiteContent>>("/api/public/content", {
        timeout: 20_000,
      });
      if (!res?.status) return { status: false, data: [], message: res?.message ?? "" };
      return okResponse(
        res.data.causes
          .filter((c) => c.focusArea === area)
          .map((c) => ({ slug: c.slug, title: c.title, location: c.location })),
      );
    },
  };
}
