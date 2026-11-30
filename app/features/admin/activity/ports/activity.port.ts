import type { UseQueryReturnType } from "@tanstack/vue-query";
import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import type { ActivityPage, EmailPage } from "../domain/activity-types";

export interface ActivityServicePort {
  changes: (ask: PageAsk) => Promise<ActivityPage>;
  emails: (ask: PageAsk & { status: string }) => Promise<EmailPage>;
}

export interface ActivityQueryPort {
  useChanges: (ask: Ref<PageAsk>) => UseQueryReturnType<ActivityPage, Error>;
  useEmails: (ask: Ref<PageAsk & { status: string }>) => UseQueryReturnType<EmailPage, Error>;
}
