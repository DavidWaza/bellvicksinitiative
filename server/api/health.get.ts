/**
 * GET /api/health — for an uptime monitor (e.g. UptimeRobot, Better Stack): 200 when the site
 * and its database answer, 503 when not. Anyone sees only { ok }. With
 * `Authorization: Bearer <CRON_SECRET>` it also says which services are set up (true/false only,
 * never a key or address).
 */
export default defineEventHandler(async (event) => {
  setHeader(event, "Cache-Control", "no-store");
  const config = useRuntimeConfig(event);
  let database = false;
  if (dbEnabled()) {
    const { error } = await serviceClient().from("settings").select("key").limit(1);
    database = !error;
  }
  const ok = !dbEnabled() || database;
  setResponseStatus(event, ok ? 200 : 503);
  if (!cronAuthorised(event)) return { ok };
  return {
    ok,
    database,
    email: Boolean(config.resendApiKey),
    payments: Boolean(config.paystackSecretKey),
    sharedStore: Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN),
    aiCovers: Boolean(config.openaiApiKey),
  };
});
