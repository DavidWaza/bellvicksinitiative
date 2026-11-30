import type { GiftItemInput } from "../domain/gift-item-form";
import type { GiftItemsQueryPort } from "../ports/gift-items.port";

/** "Give to a child" items: list, add, edit, switch on/off. */
export default function useGiftItemsApp(options: { deps: { queryPort: GiftItemsQueryPort } }) {
  const query = options.deps.queryPort.useGiftItems();
  const save = options.deps.queryPort.useSave();
  return {
    items: computed(() => query.data.value?.items ?? []),
    isLoading: query.isLoading,
    error: query.error,
    saving: save.isPending,
    save: (input: GiftItemInput, id?: string) => save.mutateAsync({ input, id }),
  };
}
