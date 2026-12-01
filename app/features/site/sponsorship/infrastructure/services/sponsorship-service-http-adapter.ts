import type { ApiResponse } from "~/shared/api-response";
import { failResponse } from "~/shared/response-helpers";
import { SITE_INFO } from "~/shared/site-info";
import { sendFiles } from "~/utils/direct-upload";
import { shrinkPhotoForUpload } from "~/utils/downscale-image";
import type { SponsorshipServicePort, Submitted } from "../../ports/sponsorship.port";

/**
 * REAL (not a mock): posts a Back to School application to our server, which emails it
 * (server/api/sponsorship/[form].post.ts). The photos are shrunk, then sent straight to private
 * storage (utils/direct-upload.ts); the form carries only their ticket. Never throws.
 */
export default function useSponsorshipServiceHttpAdapter(): SponsorshipServicePort {
  return {
    async submit({ form, data, files }) {
      try {
        const upload = await sendFiles(
          "sponsorship",
          await Promise.all(
            Object.entries(files).map(async ([field, blob]) => ({
              field,
              blob: await shrinkPhotoForUpload(blob),
            })),
          ),
        );
        return await $fetch<ApiResponse<Submitted>>(`/api/sponsorship/${form}`, {
          method: "POST",
          body: { fields: { data: JSON.stringify(data) }, upload },
          timeout: 60_000,
        });
      } catch (e) {
        return failResponse(
          { received: true, reference: "" },
          `${(e instanceof Error && e.message) || "We couldn't send this just now."} If it keeps happening, please email us at ${SITE_INFO.email}.`,
        );
      }
    },
  };
}
