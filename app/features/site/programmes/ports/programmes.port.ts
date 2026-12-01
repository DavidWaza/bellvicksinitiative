import type { UseQueryReturnType } from "@tanstack/vue-query";
import type { ApiResponse } from "~/shared/api-response";
import type { FocusAreaSlug } from "~/shared/site-routes";
import type { RelatedCause } from "../domain/programmes-content";

/** Transport port: answered over HTTP (swap point: composition/use-related-causes.ts). */
export interface ProgrammesServicePort {
  getRelatedCauses: (area: FocusAreaSlug) => Promise<ApiResponse<RelatedCause[]>>;
}

export interface ProgrammesQueryPort {
  useRelatedCausesQuery: (
    area: () => FocusAreaSlug,
  ) => UseQueryReturnType<ApiResponse<RelatedCause[]>, Error>;
}
