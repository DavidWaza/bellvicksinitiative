import type { UseMutationReturnType, UseQueryReturnType } from "@tanstack/vue-query";
import type { AdminSettings } from "../domain/settings-groups";

export interface SettingsServicePort {
  get: () => Promise<AdminSettings>;
  /** Money in naira ("" = not set). Returns the keys that changed. */
  save: (values: Record<string, string | number>) => Promise<{ changed: string[] }>;
}

export interface SettingsQueryPort {
  useSettings: () => UseQueryReturnType<AdminSettings, Error>;
  useSave: () => UseMutationReturnType<
    { changed: string[] },
    Error,
    Record<string, string | number>,
    unknown
  >;
}
