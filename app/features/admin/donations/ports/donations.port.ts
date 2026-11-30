import type {
  InfiniteData,
  UseInfiniteQueryReturnType,
  UseMutationReturnType,
} from "@tanstack/vue-query";
import type { Ref } from "vue";
import type { DonationStatus } from "../domain/donation-status";
import type { DonationFilters, DonationPage } from "../domain/donation-types";

export interface DonationsServicePort {
  list: (filters: DonationFilters, before: string | null) => Promise<DonationPage>;
  move: (
    reference: string,
    status: DonationStatus,
  ) => Promise<{ reference: string; status: DonationStatus }>;
}

export interface DonationsQueryPort {
  useDonations: (
    filters: Ref<DonationFilters>,
  ) => UseInfiniteQueryReturnType<InfiniteData<DonationPage, string | null>, Error>;
  useMove: () => UseMutationReturnType<
    { reference: string; status: DonationStatus },
    Error,
    { reference: string; status: DonationStatus },
    unknown
  >;
}
