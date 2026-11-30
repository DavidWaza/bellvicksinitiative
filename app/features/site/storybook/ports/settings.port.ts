import type { UseQueryReturnType } from "@tanstack/vue-query";
import type { ApiResponse } from "~/shared/api-response";
import type { PublicSettings } from "~/shared/site-settings";

export interface SettingsServicePort {
  /** Prices, fees and delivery time as set in the admin. */
  get: () => Promise<ApiResponse<PublicSettings>>;
}

export interface SettingsQueryPort {
  useSettingsQuery: () => UseQueryReturnType<ApiResponse<PublicSettings>, Error>;
}
