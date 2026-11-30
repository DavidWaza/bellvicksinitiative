import type { UseQueryReturnType } from "@tanstack/vue-query";
import type { Overview } from "../domain/overview-types";

export interface OverviewServicePort {
  get: () => Promise<Overview>;
}

export interface OverviewQueryPort {
  useOverview: () => UseQueryReturnType<Overview, Error>;
}
