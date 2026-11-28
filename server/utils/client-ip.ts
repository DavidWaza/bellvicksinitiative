import type { H3Event } from "h3";

/**
 * The visitor's IP, for rate and spending limits. On Vercel the platform sets `x-real-ip` (and
 * `x-vercel-forwarded-for`) itself, so visitors can't forge them; the first entry of a plain
 * `x-forwarded-for` CAN be forged (send your own header and every limit resets), so it's only the
 * last resort, for local development.
 */
export function clientIp(event: H3Event): string {
  const header = (name: string) => getHeader(event, name)?.split(",")[0]?.trim();
  return (
    header("x-real-ip") ||
    header("x-vercel-forwarded-for") ||
    getRequestIP(event) ||
    getRequestIP(event, { xForwardedFor: true }) ||
    "unknown"
  ).slice(0, 64);
}
