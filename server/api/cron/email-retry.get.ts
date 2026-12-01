/**
 * GET /api/cron/email-retry — resends failed emails (server/utils/email-retry.ts). Needs
 * `Authorization: Bearer <CRON_SECRET>`. The daily job runs the same retry; this route lets an
 * outside scheduler run it more often (Vercel's free plan allows crons only once a day).
 */
export default defineEventHandler(async (event) => {
  if (!cronAuthorised(event)) {
    setResponseStatus(event, 401);
    return { ok: false };
  }
  return { ok: true, ...(await retryFailedEmails()) };
});
