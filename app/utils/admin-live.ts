/**
 * How fresh the admin's data is (TanStack Query options, spread into each admin `useQuery`).
 *
 * ADMIN_LIVE   the overview and every list: fetched on opening, when you come back to the tab,
 *              and every 15 s while the tab is visible, so a new order, form or item offer from
 *              the website shows up without reloading.
 * ADMIN_FRESH  editors (content, a product, settings…): fetched on opening and on coming back to
 *              the tab, but never on a timer, so nothing moves while you type. Their forms only
 *              follow the server when the saved data really changed.
 *
 * And every successful change made in the admin refreshes ALL admin data at once
 * (plugins/vue-query.ts), so e.g. the overview's counts follow a status change immediately.
 */
export const ADMIN_LIVE = {
  staleTime: 0,
  refetchOnMount: "always",
  refetchOnWindowFocus: true,
  refetchInterval: 15_000,
  refetchIntervalInBackground: false,
} as const;

export const ADMIN_FRESH = {
  staleTime: 0,
  refetchOnMount: "always",
  refetchOnWindowFocus: true,
} as const;
