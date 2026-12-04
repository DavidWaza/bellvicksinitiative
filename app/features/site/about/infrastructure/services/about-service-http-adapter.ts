import type { ApiResponse } from "~/shared/api-response";
import { failResponse, okResponse } from "~/shared/response-helpers";
import type { SiteContent } from "~/shared/site-content";
import { TODO_CONTENT } from "~/shared/todo-content";
import type { AboutLive } from "../../domain/about-content";
import type { AboutServicePort } from "../../ports/about.port";

/** REAL: the published team and the CAC number from GET /api/public/content. */
export default function useAboutServiceHttpAdapter(): AboutServicePort {
  return {
    get: async () => {
      const empty: AboutLive = { team: [], registrationNumber: TODO_CONTENT };
      const res = await $fetch<ApiResponse<SiteContent>>("/api/public/content", {
        timeout: 20_000,
      }).catch(() => null);
      if (!res?.status) return failResponse(empty, res?.message ?? "");
      return okResponse<AboutLive>({
        team: res.data.team.map((m) => ({
          id: m.id,
          name: m.name,
          role: m.role || TODO_CONTENT,
          bio: (m.bio ?? "")
            .split(/\n\s*\n/)
            .map((p) => p.replace(/\s+/g, " ").trim())
            .filter(Boolean),
          image: m.image ?? undefined,
        })),
        registrationNumber: res.data.cacNumber ?? TODO_CONTENT,
      });
    },
  };
}
