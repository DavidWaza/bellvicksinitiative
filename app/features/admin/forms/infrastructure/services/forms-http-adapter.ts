import type { SubmissionPage } from "../../domain/form-types";
import type { FormsServicePort } from "../../ports/forms.port";

/** REAL: our server's /api/admin/forms (as the signed-in staff member). */
export default function useFormsHttpAdapter(): FormsServicePort {
  return {
    list: (f, before) =>
      adminFetch<SubmissionPage>("/api/admin/forms", {
        query: {
          form: f.form || undefined,
          status: f.status || undefined,
          before: before ?? undefined,
        },
      }),
    update: (id, change) =>
      adminFetch(`/api/admin/forms/${encodeURIComponent(id)}`, { method: "PATCH", body: change }),
  };
}
