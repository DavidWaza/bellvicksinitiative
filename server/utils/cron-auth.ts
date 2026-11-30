import { timingSafeEqual } from "node:crypto";
import type { H3Event } from "h3";

/**
 * Scheduled jobs (/api/cron/*) are called by Vercel Cron with `Authorization: Bearer <CRON_SECRET>`.
 * Read at RUN time: Vercel provides CRON_SECRET to the function (it isn't baked into the build).
 * Anything else is refused.
 */
export function cronAuthorised(event: H3Event): boolean {
  const secret = process.env.CRON_SECRET ?? "";
  const header = getHeader(event, "authorization") ?? "";
  if (!secret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}
