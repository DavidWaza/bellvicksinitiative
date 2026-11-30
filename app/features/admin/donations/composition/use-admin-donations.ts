import type { Ref } from "vue";
import { useDonationsQueryAdapter } from "../adapters/donations-query-adapter";
import useDonationsApp from "../application/use-donations-app";
import type { DonationFilters } from "../domain/donation-types";
import useDonationsHttpAdapter from "../infrastructure/services/donations-http-adapter";

/** Composition root for the admin's donations. */
export default function useAdminDonations(filters: Ref<DonationFilters>) {
  return useDonationsApp({
    deps: { queryPort: useDonationsQueryAdapter(useDonationsHttpAdapter()) },
    filters,
  });
}
