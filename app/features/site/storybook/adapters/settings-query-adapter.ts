import { useQuery } from "@tanstack/vue-query";
import type { SettingsQueryPort, SettingsServicePort } from "../ports/settings.port";

/** Query key owned by this slice. */
const settingsKey = ["storybook", "settings"] as const;

export function useSettingsQueryAdapter(service: SettingsServicePort): SettingsQueryPort {
  return {
    useSettingsQuery: () =>
      useQuery({ queryKey: settingsKey, queryFn: () => service.get(), staleTime: 30_000 }),
  };
}
