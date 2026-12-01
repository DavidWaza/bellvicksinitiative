import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import { useContentQueryAdapter } from "../adapters/content-query-adapter";
import {
  useCausesContentApp,
  useHomeContentApp,
  usePeopleApp,
  usePostEditorApp,
  usePostsApp,
} from "../application/use-content-app";
import useContentHttpAdapter from "../infrastructure/services/content-http-adapter";
import type { PeopleKind, PostFilters } from "../ports/content.port";

const deps = () => ({ queryPort: useContentQueryAdapter(useContentHttpAdapter()) });

/** Composition roots for the admin's content screens. */
export const useAdminHomeContent = () => useHomeContentApp({ deps: deps() });
export const useAdminCauses = () => useCausesContentApp({ deps: deps() });
export const useAdminPosts = (ask: Ref<PostFilters & PageAsk>) =>
  usePostsApp({ deps: deps(), ask });
export const useAdminPost = (id: () => string) => usePostEditorApp({ deps: deps(), id });
export const useAdminPeople = <K extends PeopleKind>(kind: K) =>
  usePeopleApp({ deps: deps(), kind });
