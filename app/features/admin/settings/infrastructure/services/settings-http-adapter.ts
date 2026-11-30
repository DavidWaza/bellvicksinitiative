import type { AdminSettings } from "../../domain/settings-groups";
import type { SettingsServicePort } from "../../ports/settings.port";

/** REAL: our server's /api/admin/settings (as the signed-in staff member). */
export default function useSettingsHttpAdapter(): SettingsServicePort {
  return {
    get: () => adminFetch<AdminSettings>("/api/admin/settings"),
    save: (values) => adminFetch("/api/admin/settings", { method: "PATCH", body: { values } }),
  };
}
