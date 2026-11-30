import type { Overview } from "../../domain/overview-types";
import type { OverviewServicePort } from "../../ports/overview.port";

/** REAL: our server's /api/admin/overview (as the signed-in staff member). */
export default function useOverviewHttpAdapter(): OverviewServicePort {
  return { get: () => adminFetch<Overview>("/api/admin/overview") };
}
