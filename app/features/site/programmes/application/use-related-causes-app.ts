import { readApiData } from "~/shared/response-helpers";
import type { FocusAreaSlug } from "~/shared/site-routes";
import type { RelatedCause } from "../domain/programmes-content";
import type { ProgrammesQueryPort } from "../ports/programmes.port";

/** The causes staff filed under this focus area (admin → Causes), in their order. */
export function useRelatedCausesApp(options: {
  deps: { queryPort: ProgrammesQueryPort };
  area: () => FocusAreaSlug;
}) {
  const query = options.deps.queryPort.useRelatedCausesQuery(options.area);
  return {
    causes: computed<RelatedCause[]>(() => readApiData(query.data.value, [] as RelatedCause[])),
    suspense: query.suspense,
  };
}
