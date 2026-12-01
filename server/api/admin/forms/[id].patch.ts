import {
  FORM_HANDLERS,
  SUBMISSION_STATUS_LABELS,
  type SubmissionStatus,
} from "../../../../app/features/admin/forms/domain/form-status";

/** PATCH /api/admin/forms/:id {status?, notes?} — updates a submission's status and/or team notes. */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, FORM_HANDLERS);
  const id = String(getRouterParam(event, "id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return apiFail("Submission not found.");
  const body = await readBody<{ status?: string; notes?: string }>(event).catch(() => null);

  const change: { status?: SubmissionStatus; notes?: string } = {};
  if (body?.status !== undefined) {
    if (!(String(body.status) in SUBMISSION_STATUS_LABELS))
      return apiFail("Choose a valid status.");
    change.status = body.status as SubmissionStatus;
  }
  if (body?.notes !== undefined) change.notes = String(body.notes).slice(0, 2000);
  if (!Object.keys(change).length) return apiFail("Nothing to change.");

  const { data: before } = await staff.db
    .from("form_submissions")
    .select("status, notes")
    .eq("id", id)
    .maybeSingle();
  if (!before) return apiFail("Submission not found.");
  const { error } = await staff.db.from("form_submissions").update(change).eq("id", id);
  if (error) return apiFail("We couldn't save that just now.");
  await audit(event, staff, "form.update", "form_submissions", id, before, change);
  return adminOk({ id, ...change });
});
