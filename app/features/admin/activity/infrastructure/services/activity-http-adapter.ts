import type { ActivityPage, EmailPage } from "../../domain/activity-types";
import type { ActivityServicePort } from "../../ports/activity.port";

/** REAL: our server's /api/admin/activity (owners and admins only). */
export default function useActivityHttpAdapter(): ActivityServicePort {
  return {
    changes: ({ page, pageSize }) =>
      adminFetch<ActivityPage>("/api/admin/activity", { query: { page, pageSize } }),
    emails: ({ page, pageSize, status }) =>
      adminFetch<EmailPage>("/api/admin/activity/emails", {
        query: { page, pageSize, status: status || undefined },
      }),
  };
}
