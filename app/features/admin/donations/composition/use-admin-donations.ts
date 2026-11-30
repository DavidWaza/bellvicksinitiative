import type { Ref } from "vue";
import type { PageAsk } from "~/shared/paging";
import { useDonationsQueryAdapter } from "../adapters/donations-query-adapter";
import useDonationsApp from "../application/use-donations-app";
import type { DonationFilters } from "../domain/donation-types";
import useDonationsHttpAdapter from "../infrastructure/services/donations-http-adapter";

/** Composition root for the admin's donations. */
export default function useAdminDonations(ask: Ref<DonationFilters & PageAsk>) {
  return useDonationsApp({
    deps: { queryPort: useDonationsQueryAdapter(useDonationsHttpAdapter()) },
    ask,
  });
}
