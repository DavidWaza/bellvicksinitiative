import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import type { SettingsQueryPort, SettingsServicePort } from "../ports/settings.port";

/** Query key owned by this slice. */
const settingsKey = ["admin", "settings"] as const;

export function useSettingsQueryAdapter(service: SettingsServicePort): SettingsQueryPort {
  return {
    useSettings: () =>
      useQuery({ queryKey: settingsKey, queryFn: () => service.get(), staleTime: 10_000 }),
    useSave: () => {
      const client = useQueryClient();
      return useMutation({
        mutationFn: (values) => service.save(values),
        onSuccess: () => client.invalidateQueries({ queryKey: settingsKey }),
      });
    },
  };
}
