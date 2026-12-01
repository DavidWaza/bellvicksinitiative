import { useDonateMutationAdapter } from "../adapters/donate-mutation-adapter";
import { useDonateQueryAdapter } from "../adapters/donate-query-adapter";
import useDonateApp, { useDonationTargetsApp } from "../application/use-donate-app";
import useDonateServiceHttpAdapter from "../infrastructure/services/donate-service-http-adapter";

/** THE SWAP POINT is the service line below. */
export default function useDonate() {
  const service = useDonateServiceHttpAdapter(); // our server: Paystack for naira gifts, email for pledges
  return useDonateApp({ deps: { mutationPort: useDonateMutationAdapter(service) } });
}

/** The causes a gift can go to, fetched in the browser (the donate page is prerendered). */
export function useDonationTargets() {
  const service = useDonateServiceHttpAdapter();
  return useDonationTargetsApp({ deps: { queryPort: useDonateQueryAdapter(service) } });
}
