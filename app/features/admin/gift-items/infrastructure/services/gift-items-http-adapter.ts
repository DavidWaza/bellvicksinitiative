import type { AdminGiftItem } from "../../domain/gift-item-form";
import type { GiftItemsServicePort } from "../../ports/gift-items.port";

/** REAL: our server's /api/admin/gift-items (as the signed-in staff member). */
export default function useGiftItemsHttpAdapter(): GiftItemsServicePort {
  return {
    list: () => adminFetch<{ items: AdminGiftItem[] }>("/api/admin/gift-items"),
    save: (input, id) =>
      id
        ? adminFetch(`/api/admin/gift-items/${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: input,
          })
        : adminFetch("/api/admin/gift-items", { method: "POST", body: input }),
  };
}
