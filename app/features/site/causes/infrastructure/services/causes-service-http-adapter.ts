import type { ApiResponse } from "~/shared/api-response";
import { causeImage, type PublicCause } from "~/shared/causes";
import { okResponse } from "~/shared/response-helpers";
import type { SiteContent } from "~/shared/site-content";
import { TODO_CONTENT } from "~/shared/todo-content";
import type { Cause } from "../../domain/cause-types";
import type { CausesServicePort } from "../../ports/causes.port";

/** A published cause as this slice shows it. Figures and status not entered are TODO_CONTENT. */
function toCause(c: PublicCause): Cause {
  return {
    slug: c.slug,
    title: c.title,
    location: c.location,
    summary: c.summary,
    description: c.description,
    supports: c.supports,
    focusArea: c.focusArea,
    tag: c.tag ?? undefined,
    status: c.status ?? TODO_CONTENT,
    raised: c.raised ?? TODO_CONTENT,
    goal: c.goal ?? TODO_CONTENT,
    currency: "NGN",
    image: causeImage(c),
  };
}

/** REAL: the published causes from GET /api/public/content (admin → Causes). */
export default function useCausesServiceHttpAdapter(): CausesServicePort {
  const causes = async (): Promise<ApiResponse<Cause[]>> => {
    const res = await $fetch<ApiResponse<SiteContent>>("/api/public/content", {
      timeout: 20_000,
    });
    if (!res?.status) return { status: false, data: [], message: res?.message ?? "" };
    return okResponse(res.data.causes.map(toCause));
  };
  return {
    getCauses: causes,
    getCause: async (slug) => {
      const res = await causes();
      return { ...res, data: res.data.find((c) => c.slug === slug) ?? null };
    },
  };
}
