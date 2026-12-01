import type { ApiResponse } from "~/shared/api-response";
import { failResponse } from "~/shared/response-helpers";
import { SITE_INFO } from "~/shared/site-info";
import { sendFiles, type FileToSend } from "~/utils/direct-upload";
import { shrinkPhotoForUpload } from "~/utils/downscale-image";
import type { ItemDonationReceived, ItemDonationServicePort } from "../../ports/item-donation.port";

/**
 * REAL (not a mock): posts a "Donate an item" offer to our server, which emails the donations
 * inbox (server/api/shop/donate-item.post.ts). Photos are shrunk, then every file goes straight to
 * private storage (utils/direct-upload.ts); a PDF receipt is sent as it is. Never throws.
 */
export default function useItemDonationHttpAdapter(): ItemDonationServicePort {
  const asUpload = async (file: Blob) =>
    file.type === "application/pdf" ? file : await shrinkPhotoForUpload(file, 1400);
  return {
    async submit({ data, photos, receipt, proof }) {
      try {
        const files: FileToSend[] = [
          ...(await Promise.all(
            photos.map(async (photo) => ({
              field: "photos",
              blob: await shrinkPhotoForUpload(photo, 1400),
            })),
          )),
          ...(receipt ? [{ field: "receipt", blob: await asUpload(receipt) }] : []),
          ...(proof ? [{ field: "proof", blob: await asUpload(proof) }] : []),
        ];
        const upload = await sendFiles("item-donation", files);
        return await $fetch<ApiResponse<ItemDonationReceived>>("/api/shop/donate-item", {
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
