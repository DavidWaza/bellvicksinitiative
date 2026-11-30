import { OVERVIEW_CARDS } from "../domain/overview-types";
import type { OverviewQueryPort } from "../ports/overview.port";

/** The overview: numbers, and which cards this role should see. */
export default function useOverviewApp(options: { deps: { queryPort: OverviewQueryPort } }) {
  const query = options.deps.queryPort.useOverview();
  const sees = (card: keyof typeof OVERVIEW_CARDS) =>
    computed(() =>
      query.data.value ? OVERVIEW_CARDS[card].includes(query.data.value.role) : false,
    );
  return {
    overview: query.data,
    isLoading: query.isLoading,
    error: query.error,
    show: {
      orders: sees("orders"),
      make: sees("make"),
      forms: sees("forms"),
      pledges: sees("pledges"),
      offers: sees("offers"),
      emails: sees("emails"),
    },
  };
}
