import type { Ref } from "vue";
import { useFormsQueryAdapter } from "../adapters/forms-query-adapter";
import useFormsApp from "../application/use-forms-app";
import type { SubmissionFilters } from "../domain/form-types";
import useFormsHttpAdapter from "../infrastructure/services/forms-http-adapter";

/** Composition root for the admin's form submissions. */
export default function useAdminForms(filters: Ref<SubmissionFilters>) {
  return useFormsApp({
    deps: { queryPort: useFormsQueryAdapter(useFormsHttpAdapter()) },
    filters,
  });
}
