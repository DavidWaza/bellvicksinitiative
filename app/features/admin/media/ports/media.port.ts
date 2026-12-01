import type { UseMutationReturnType, UseQueryReturnType } from "@tanstack/vue-query";
import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import type { MediaInput, MediaPage } from "../domain/media-form";

export type MediaChange =
  | { type: "add"; photo: Blob; input: MediaInput }
  | { type: "save"; id: string; input: MediaInput }
  | { type: "remove"; id: string };

export interface MediaServicePort {
  list: (ask: PageAsk & { q: string }) => Promise<MediaPage>;
  change: (change: MediaChange) => Promise<{ id: string }>;
}

export interface MediaQueryPort {
  useMedia: (ask: Ref<PageAsk & { q: string }>) => UseQueryReturnType<MediaPage, Error>;
  useChange: () => UseMutationReturnType<{ id: string }, Error, MediaChange, unknown>;
}
