/**
 * GET /api/admin/activity?page=&pageSize= — the audit log (every change made in the admin),
 * newest first. Owners and admins only (the database enforces the same).
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, ["owner", "admin"]);
  const { rows, info, error } = await runPaged(
    (from, to) =>
      staff.db
        .from("audit_log")
        .select("id, actor_email, action, entity, entity_id, before, after, at", { count: "exact" })
        .order("at", { ascending: false })
        .range(from, to),
    readPaging(event),
  );
  if (error && error.code !== "PGRST103")
    return apiFail("We couldn't load the activity log just now.");
  return adminOk({ entries: rows, ...info });
});
