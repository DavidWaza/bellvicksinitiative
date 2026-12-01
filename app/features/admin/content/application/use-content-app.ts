import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import type {
  CauseCreateInput,
  CauseInput,
  HomeInput,
  PostInput,
  PublishStatus,
  TeamMemberInput,
  TestimonialInput,
} from "../domain/content-forms";
import type { AdminTeamMember, AdminTestimonial } from "../domain/content-types";
import type { ContentQueryPort, PeopleKind, PostFilters } from "../ports/content.port";

type Deps = { deps: { queryPort: ContentQueryPort } };

/** Homepage: impact figures, the story, the CAC number. */
export function useHomeContentApp(options: Deps) {
  const query = options.deps.queryPort.useHome();
  const change = options.deps.queryPort.useChange();
  return {
    home: query.data,
    isLoading: query.isLoading,
    error: query.error,
    saving: change.isPending,
    save: (input: HomeInput) => change.mutateAsync({ type: "home", input }),
  };
}

/** The causes: add, edit (location, order, shown or not…) and delete. */
export function useCausesContentApp(options: Deps) {
  const query = options.deps.queryPort.useCauses();
  const change = options.deps.queryPort.useChange();
  return {
    causes: computed(() => query.data.value?.causes ?? []),
    isLoading: query.isLoading,
    error: query.error,
    saving: change.isPending,
    save: (slug: string, input: CauseInput) => change.mutateAsync({ type: "cause", slug, input }),
    create: (input: CauseCreateInput) => change.mutateAsync({ type: "createCause", input }),
    remove: (slug: string) => change.mutateAsync({ type: "deleteCause", slug }),
  };
}

/** The posts list, page by page. */
export function usePostsApp(options: Deps & { ask: Ref<PostFilters & PageAsk> }) {
  const query = options.deps.queryPort.usePosts(options.ask);
  return {
    posts: computed(() => query.data.value?.posts ?? []),
    total: computed(() => query.data.value?.total ?? 0),
    servedPage: computed(() => query.data.value?.page),
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
  };
}

/** One post in the editor ("" = a new post). */
export function usePostEditorApp(options: Deps & { id: () => string }) {
  const query = options.deps.queryPort.usePost(options.id);
  const change = options.deps.queryPort.useChange();
  return {
    post: query.data,
    isLoading: query.isLoading,
    error: query.error,
    busy: change.isPending,
    create: async (input: PostInput) =>
      (await change.mutateAsync({ type: "createPost", input })).id ?? "",
    save: (input: PostInput) =>
      change.mutateAsync({ type: "updatePost", id: options.id(), post: input }),
    setStatus: (status: PublishStatus) =>
      change.mutateAsync({ type: "updatePost", id: options.id(), status }),
    remove: () => change.mutateAsync({ type: "deletePost", id: options.id() }),
  };
}

/** Testimonials or the team. */
export function usePeopleApp<K extends PeopleKind>(options: Deps & { kind: K }) {
  type Item = K extends "team" ? AdminTeamMember : AdminTestimonial;
  type Input = K extends "team" ? TeamMemberInput : TestimonialInput;
  const query = options.deps.queryPort.usePeople(options.kind);
  const change = options.deps.queryPort.useChange();
  return {
    items: computed(() => (query.data.value?.items ?? []) as Item[]),
    isLoading: query.isLoading,
    error: query.error,
    saving: change.isPending,
    add: (input: Input) => change.mutateAsync({ type: "addPerson", kind: options.kind, input }),
    save: (id: string, input: Input) =>
      change.mutateAsync({ type: "savePerson", kind: options.kind, id, input }),
    remove: (id: string) => change.mutateAsync({ type: "removePerson", kind: options.kind, id }),
  };
}
