import { useGiftItemsQueryAdapter } from "../adapters/gift-items-query-adapter";
import useGiftItemsApp from "../application/use-gift-items-app";
import useGiftItemsHttpAdapter from "../infrastructure/services/gift-items-http-adapter";

/** Composition root for the admin's "Give to a child" items. */
export default function useAdminGiftItems() {
  return useGiftItemsApp({
    deps: { queryPort: useGiftItemsQueryAdapter(useGiftItemsHttpAdapter()) },
  });
}
