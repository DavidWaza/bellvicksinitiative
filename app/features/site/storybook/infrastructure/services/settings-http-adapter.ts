import type { ApiResponse } from "~/shared/api-response";
import type { PublicSettings } from "~/shared/site-settings";
import type { SettingsServicePort } from "../../ports/settings.port";

/** REAL: our server's public settings (server/api/public/settings.get.ts), set in the admin. */
export default function useSettingsHttpAdapter(): SettingsServicePort {
  return {
    get: () => $fetch<ApiResponse<PublicSettings>>("/api/public/settings", { timeout: 20_000 }),
  };
}
