import type { UseMutationReturnType, UseQueryReturnType } from "@tanstack/vue-query";
import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import type { SubmissionStatus } from "../domain/form-status";
import type { SubmissionFilters, SubmissionPage } from "../domain/form-types";

type Change = { status?: SubmissionStatus; notes?: string };

export interface FormsServicePort {
  list: (ask: SubmissionFilters & PageAsk) => Promise<SubmissionPage>;
  update: (id: string, change: Change) => Promise<{ id: string } & Change>;
}

export interface FormsQueryPort {
  useSubmissions: (
    ask: Ref<SubmissionFilters & PageAsk>,
  ) => UseQueryReturnType<SubmissionPage, Error>;
  useUpdate: () => UseMutationReturnType<
    { id: string } & Change,
    Error,
    { id: string; change: Change },
    unknown
  >;
}
