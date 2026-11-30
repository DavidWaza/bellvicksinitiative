import type { UseMutationReturnType, UseQueryReturnType } from "@tanstack/vue-query";
import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import type { DonationStatus } from "../domain/donation-status";
import type { DonationFilters, DonationPage } from "../domain/donation-types";

export interface DonationsServicePort {
  list: (ask: DonationFilters & PageAsk) => Promise<DonationPage>;
  move: (
    reference: string,
    status: DonationStatus,
  ) => Promise<{ reference: string; status: DonationStatus }>;
}

export interface DonationsQueryPort {
  useDonations: (ask: Ref<DonationFilters & PageAsk>) => UseQueryReturnType<DonationPage, Error>;
  useMove: () => UseMutationReturnType<
    { reference: string; status: DonationStatus },
    Error,
    { reference: string; status: DonationStatus },
    unknown
  >;
}
