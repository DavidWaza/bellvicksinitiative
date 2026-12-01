import {
  FORM_HANDLERS,
  SUBMISSION_STATUS_LABELS,
  type SubmissionStatus,
} from "../../../../app/features/admin/forms/domain/form-status";

/** GET /api/admin/forms?form=&status=&page=&pageSize= — website form submissions, newest first. */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, FORM_HANDLERS);
  const q = getQuery(event);
  const form = String(q.form ?? "")
    .replace(/[^a-z-]/g, "")
    .slice(0, 30);
  const status = String(q.status ?? "");

  const { rows, info, error } = await runPaged((from, to) => {
    let query = staff.db
      .from("form_submissions")
      .select("id, form, inbox, status, name, email, payload, notes, created_at, updated_at", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range(from, to);
    if (form) query = query.eq("form", form);
    if (status in SUBMISSION_STATUS_LABELS) query = query.eq("status", status as SubmissionStatus);
    return query;
  }, readPaging(event));
  if (error && error.code !== "PGRST103") return apiFail("We couldn't load the forms just now.");
  return adminOk({ submissions: rows, ...info });
});
