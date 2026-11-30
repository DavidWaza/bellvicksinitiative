import type { DonationPage } from "../../domain/donation-types";
import type { DonationsServicePort } from "../../ports/donations.port";

/** REAL: our server's /api/admin/donations (as the signed-in staff member). */
export default function useDonationsHttpAdapter(): DonationsServicePort {
  return {
    list: (f, before) =>
      adminFetch<DonationPage>("/api/admin/donations", {
        query: {
          status: f.status || undefined,
          kind: f.kind || undefined,
          before: before ?? undefined,
        },
      }),
    move: (reference, status) =>
      adminFetch(`/api/admin/donations/${encodeURIComponent(reference)}`, {
        method: "PATCH",
        body: { status },
      }),
  };
}
