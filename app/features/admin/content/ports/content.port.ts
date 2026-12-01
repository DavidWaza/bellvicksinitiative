import type { UseMutationReturnType, UseQueryReturnType } from "@tanstack/vue-query";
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
import type {
  AdminCause,
  AdminHome,
  AdminPost,
  AdminPostPage,
  AdminTeamMember,
  AdminTestimonial,
} from "../domain/content-types";

export type PeopleKind = "testimonials" | "team";

/** Every change staff can make to the content, as one command (one mutation, one refresh rule). */
export type ContentChange =
  | { type: "home"; input: HomeInput }
  | { type: "cause"; slug: string; input: CauseInput }
  | { type: "createCause"; input: CauseCreateInput }
  | { type: "deleteCause"; slug: string }
  | { type: "createPost"; input: PostInput }
  | { type: "updatePost"; id: string; post?: PostInput; status?: PublishStatus }
  | { type: "deletePost"; id: string }
  | { type: "addPerson"; kind: PeopleKind; input: TestimonialInput | TeamMemberInput }
  | { type: "savePerson"; kind: PeopleKind; id: string; input: TestimonialInput | TeamMemberInput }
  | { type: "removePerson"; kind: PeopleKind; id: string };

export interface PostFilters {
  status: PublishStatus | "";
  kind: "news" | "story" | "";
}

export interface ContentServicePort {
  home: () => Promise<AdminHome>;
  causes: () => Promise<{ causes: AdminCause[] }>;
  posts: (ask: PostFilters & PageAsk) => Promise<AdminPostPage>;
  post: (id: string) => Promise<AdminPost>;
  people: (kind: PeopleKind) => Promise<{ items: (AdminTestimonial | AdminTeamMember)[] }>;
  change: (change: ContentChange) => Promise<{ id?: string } & Partial<AdminPost>>;
}

export interface ContentQueryPort {
  useHome: () => UseQueryReturnType<AdminHome, Error>;
  useCauses: () => UseQueryReturnType<{ causes: AdminCause[] }, Error>;
  usePosts: (ask: Ref<PostFilters & PageAsk>) => UseQueryReturnType<AdminPostPage, Error>;
  usePost: (id: () => string) => UseQueryReturnType<AdminPost, Error>;
  usePeople: (
    kind: PeopleKind,
  ) => UseQueryReturnType<{ items: (AdminTestimonial | AdminTeamMember)[] }, Error>;
  useChange: () => UseMutationReturnType<
    { id?: string } & Partial<AdminPost>,
    Error,
    ContentChange,
    unknown
  >;
}
