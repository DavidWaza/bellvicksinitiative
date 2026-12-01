import type { ApiResponse } from "~/shared/api-response";
import { failResponse } from "~/shared/response-helpers";
import { sendFiles } from "~/utils/direct-upload";
import { shrinkPhotoForUpload } from "~/utils/downscale-image";
import type { GenerateInput } from "../../ports/storybook.port";

/**
 * REAL (not a mock): emails the finished questionnaire and the child's photo to the storybook
 * inbox via our server (server/api/storybook/submission.post.ts). The photo goes straight to
 * private storage first (utils/direct-upload.ts); the form carries only its ticket. Never throws.
 */
export async function submitStorybookHttp(
  input: GenerateInput,
  photo: Blob | null,
): Promise<ApiResponse<{ received: true } | null>> {
  try {
    const upload = photo
      ? await sendFiles("storybook", [{ field: "photo", blob: await shrinkPhotoForUpload(photo) }])
      : "";
    return await $fetch("/api/storybook/submission", {
      method: "POST",
      body: { fields: { draft: JSON.stringify(input) }, upload },
      timeout: 60_000,
    });
  } catch (e) {
    return failResponse(
      null,
      (e instanceof Error && e.message) || "We couldn't send your storybook details.",
    );
  }
}
