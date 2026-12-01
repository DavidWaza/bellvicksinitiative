/**
 * GET /api/cron/abandoned-checkouts — releases stock held by checkouts unpaid for 24 h and clears
 * unclaimed uploads (server/utils/abandoned-checkouts.ts). Needs `Authorization: Bearer
 * <CRON_SECRET>`. The daily job does the same; this route lets an outside scheduler run it hourly.
 */
export default defineEventHandler(async (event) => {
  if (!cronAuthorised(event)) {
    setResponseStatus(event, 401);
    return { ok: false };
  }
  try {
    return { ok: true, ...(await abandonStaleCheckouts()) };
  } catch (e) {
    // oxlint-disable-next-line no-console
    console.error("[cron abandoned-checkouts]", e);
    setResponseStatus(event, 500);
    return { ok: false };
  }
});
