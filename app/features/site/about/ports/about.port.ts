import type { UseQueryReturnType } from "@tanstack/vue-query";
import type { ApiResponse } from "~/shared/api-response";
import type { AboutLive } from "../domain/about-content";

export interface AboutServicePort {
  /** The team and the CAC number, as entered in the admin. */
  get: () => Promise<ApiResponse<AboutLive>>;
}

export interface AboutQueryPort {
  useAboutQuery: () => UseQueryReturnType<ApiResponse<AboutLive>, Error>;
}
