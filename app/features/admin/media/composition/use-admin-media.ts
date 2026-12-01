import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import { useMediaQueryAdapter } from "../adapters/media-query-adapter";
import useMediaApp from "../application/use-media-app";
import useMediaHttpAdapter from "../infrastructure/services/media-http-adapter";

/** Composition root for the admin's photo library. */
export default function useAdminMedia(ask: Ref<PageAsk & { q: string }>) {
  return useMediaApp({
    deps: {
      queryPort: useMediaQueryAdapter(useMediaHttpAdapter()),
      shrink: (file) => shrinkPhotoForUpload(file),
    },
    ask,
  });
}
