import type {
  InfiniteData,
  UseInfiniteQueryReturnType,
  UseMutationReturnType,
} from "@tanstack/vue-query";
import type { Ref } from "vue";
import type { SubmissionStatus } from "../domain/form-status";
import type { SubmissionFilters, SubmissionPage } from "../domain/form-types";

type Change = { status?: SubmissionStatus; notes?: string };

export interface FormsServicePort {
  list: (filters: SubmissionFilters, before: string | null) => Promise<SubmissionPage>;
  update: (id: string, change: Change) => Promise<{ id: string } & Change>;
}

export interface FormsQueryPort {
  useSubmissions: (
    filters: Ref<SubmissionFilters>,
  ) => UseInfiniteQueryReturnType<InfiniteData<SubmissionPage, string | null>, Error>;
  useUpdate: () => UseMutationReturnType<
    { id: string } & Change,
    Error,
    { id: string; change: Change },
    unknown
  >;
}
