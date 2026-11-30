import type { SettingsQueryPort } from "../ports/settings.port";

/** The site's settings: read them, save the ones that changed. */
export default function useSettingsApp(options: { deps: { queryPort: SettingsQueryPort } }) {
  const query = options.deps.queryPort.useSettings();
  const save = options.deps.queryPort.useSave();
  return {
    settings: query.data,
    isLoading: query.isLoading,
    error: query.error,
    saving: save.isPending,
    save: (values: Record<string, string | number>) => save.mutateAsync(values),
  };
}
