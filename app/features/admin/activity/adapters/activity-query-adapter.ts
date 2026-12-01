import { keepPreviousData, useQuery } from "@tanstack/vue-query";
import type { ActivityQueryPort, ActivityServicePort } from "../ports/activity.port";

/** Query keys owned by this slice. */
const activityKeys = {
  changes: (ask: object) => ["admin", "activity", "changes", ask] as const,
  emails: (ask: object) => ["admin", "activity", "emails", ask] as const,
};

export function useActivityQueryAdapter(service: ActivityServicePort): ActivityQueryPort {
  return {
    // keepPreviousData: the current page stays on screen while the next one loads.
    useChanges: (ask) =>
      useQuery({
        queryKey: computed(() => activityKeys.changes({ ...ask.value })),
        queryFn: () => service.changes(ask.value),
        placeholderData: keepPreviousData,
        ...ADMIN_LIVE, // utils/admin-live.ts
      }),
    useEmails: (ask) =>
      useQuery({
        queryKey: computed(() => activityKeys.emails({ ...ask.value })),
        queryFn: () => service.emails(ask.value),
        placeholderData: keepPreviousData,
        ...ADMIN_LIVE, // utils/admin-live.ts
      }),
  };
}
