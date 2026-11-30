/** Statuses an email can have in the log (server/utils/email.ts, the retry job, Resend's webhook). */
const EMAIL_STATUSES = ["pending", "sent", "delivered", "delayed", "failed", "bounced"];

/**
 * GET /api/admin/activity/emails?status=&page=&pageSize= — every email the website sent (or
 * tried to), newest first, so a failed or bounced one is easy to find. Owners and admins only.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, ["owner", "admin"]);
  const status = String(getQuery(event).status ?? "");
  const { rows, info, error } = await runPaged((from, to) => {
    let query = staff.db
      .from("email_outbox")
      .select(
        "id, to_email, inbox, subject, status, attempts, related_type, related_id, created_at, last_error",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);
    if (EMAIL_STATUSES.includes(status)) query = query.eq("status", status);
    return query;
  }, readPaging(event));
  if (error && error.code !== "PGRST103") return apiFail("We couldn't load the emails just now.");
  return adminOk({ emails: rows, ...info });
});
