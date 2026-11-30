import type { InfiniteData, UseInfiniteQueryReturnType } from "@tanstack/vue-query";
import type { ActivityPage } from "../domain/activity-types";

export interface ActivityServicePort {
  list: (before: string | null) => Promise<ActivityPage>;
}

export interface ActivityQueryPort {
  useActivity: () => UseInfiniteQueryReturnType<InfiniteData<ActivityPage, string | null>, Error>;
}
