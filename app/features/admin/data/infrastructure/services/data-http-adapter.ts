import type { PersonRecords } from "../../domain/exports";
import type { DataServicePort, EraseResult } from "../../ports/data.port";

/** REAL: our server's /api/admin/privacy (owners and admins). */
export default function useDataHttpAdapter(): DataServicePort {
  return {
    lookup: (email) => adminFetch<PersonRecords>("/api/admin/privacy", { query: { email } }),
    erase: (email, confirm) =>
      adminFetch<EraseResult>("/api/admin/privacy/erase", {
        method: "POST",
        body: { email, confirm },
      }),
  };
}
