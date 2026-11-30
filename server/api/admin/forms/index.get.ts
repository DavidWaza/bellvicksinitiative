import {
  FORM_HANDLERS,
  SUBMISSION_STATUS_LABELS,
  type SubmissionStatus,
} from "../../../../app/features/admin/forms/domain/form-status";

/** GET /api/admin/forms?form=&status=&before= — website form submissions, newest first, 25 a page. */
const PAGE = 25;

export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, FORM_HANDLERS);
  const q = getQuery(event);
  const form = String(q.form ?? "").replace(/[^a-z-]/g, "").slice(0, 30);
  const status = String(q.status ?? "");
  const before = String(q.before ?? "");

  let query = staff.db
    .from("form_submissions")
    .select("id, form, inbox, status, name, email, payload, notes, created_at, updated_at")
    .order("created_at", { ascending: false })
    .limit(PAGE + 1);
  if (form) query = query.eq("form", form);
  if (status in SUBMISSION_STATUS_LABELS) query = query.eq("status", status as SubmissionStatus);
  if (before && !Number.isNaN(Date.parse(before))) query = query.lt("created_at", before);

  const { data, error } = await query;
  if (error) return apiFail("We couldn't load the forms just now.");
  const rows = data ?? [];
  return adminOk({
    submissions: rows.slice(0, PAGE),
    nextBefore: rows.length > PAGE ? rows[PAGE - 1]!.created_at : null,
  });
});
