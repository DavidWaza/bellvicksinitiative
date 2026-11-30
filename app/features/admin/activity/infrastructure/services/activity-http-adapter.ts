import type { ActivityPage } from "../../domain/activity-types";
import type { ActivityServicePort } from "../../ports/activity.port";

/** REAL: our server's /api/admin/activity (owners and admins only). */
export default function useActivityHttpAdapter(): ActivityServicePort {
  return {
    list: (before) =>
      adminFetch<ActivityPage>("/api/admin/activity", { query: { before: before ?? undefined } }),
  };
}
