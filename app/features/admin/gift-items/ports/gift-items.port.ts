import type { UseMutationReturnType, UseQueryReturnType } from "@tanstack/vue-query";
import type { AdminGiftItem, GiftItemInput } from "../domain/gift-item-form";

export interface GiftItemsServicePort {
  list: () => Promise<{ items: AdminGiftItem[] }>;
  /** Creates (no id) or updates (id) an item. */
  save: (input: GiftItemInput, id?: string) => Promise<{ id: string }>;
}

export interface GiftItemsQueryPort {
  useGiftItems: () => UseQueryReturnType<{ items: AdminGiftItem[] }, Error>;
  useSave: () => UseMutationReturnType<
    { id: string },
    Error,
    { input: GiftItemInput; id?: string },
    unknown
  >;
}
