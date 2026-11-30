/**
 * GET /api/admin/activity?before= — the audit log (every admin action) and recent emails,
 * newest first. Owners and admins only (the database enforces the same).
 */
const PAGE = 50;

export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, ["owner", "admin"]);
  const before = String(getQuery(event).before ?? "");

  let query = staff.db
    .from("audit_log")
    .select("id, actor_email, action, entity, entity_id, before, after, at")
    .order("at", { ascending: false })
    .limit(PAGE + 1);
  if (before && !Number.isNaN(Date.parse(before))) query = query.lt("at", before);

  const [log, emails] = await Promise.all([
    query,
    staff.db
      .from("email_outbox")
      .select("to_email, inbox, subject, status, related_type, related_id, created_at, last_error")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);
  if (log.error) return apiFail("We couldn't load the activity log just now.");
  const rows = log.data ?? [];
  return adminOk({
    entries: rows.slice(0, PAGE),
    nextBefore: rows.length > PAGE ? rows[PAGE - 1]!.at : null,
    emails: emails.data ?? [],
  });
});
