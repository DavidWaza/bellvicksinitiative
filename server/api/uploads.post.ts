import type { UploadAsk } from "../../app/shared/uploads";

/**
 * POST /api/uploads {purpose, files: [{field, type, bytes}]} — one-time links for the browser to
 * send a form's files straight to private storage (server/utils/uploads.ts), and the ticket the
 * form then carries. Limited per visitor and for the whole site (shared store), so the bucket
 * can't be filled by someone scripting it; unclaimed files are deleted after a day.
 */
export default defineEventHandler(async (event) => {
  if (!dbEnabled()) return apiFail("Files can't be received just now. Please email them to us.");
  const ip = clientIp(event);
  const hour = Math.floor(Date.now() / 3_600_000);
  const day = Math.floor(Date.now() / 86_400_000);
  // The visitor's own limit first, so one visitor can't use up everyone's.
  if ((await kvIncr(`limit:uploads:${ip}:${hour}`, 3600)) > 30)
    return apiFail("Too many uploads just now. Please try again in an hour, or email us.");
  if ((await kvIncr(`limit:uploads:site:${day}`, 86_400)) > 3000)
    return apiFail("We can't receive more files today. Please try again tomorrow, or email us.");

  const ask = await readBody<UploadAsk>(event).catch(() => null);
  if (!ask) return apiFail("Some details were missing.");
  const grant = await grantUploads(event, ask);
  if (typeof grant === "string") return apiFail(grant);
  setHeader(event, "Cache-Control", "no-store");
  return { status: true as const, message: "", data: grant };
});
