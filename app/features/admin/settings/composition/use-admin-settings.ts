import { useSettingsQueryAdapter } from "../adapters/settings-query-adapter";
import useSettingsApp from "../application/use-settings-app";
import useSettingsHttpAdapter from "../infrastructure/services/settings-http-adapter";

/** Composition root for the admin's Settings screen. */
export default function useAdminSettings() {
  return useSettingsApp({ deps: { queryPort: useSettingsQueryAdapter(useSettingsHttpAdapter()) } });
}
