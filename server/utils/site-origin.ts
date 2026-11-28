import type { H3Event } from "h3";

/**
 * Where Paystack sends the customer back after paying. Built from the request (so Vercel preview
 * deployments and local testing return to themselves), but ONLY for hosts we own: the site's own
 * domain (with or without www), Vercel previews and localhost. Anything else (a forged Host
 * header) falls back to the configured site address.
 */
export function siteOrigin(event: H3Event): string {
  const site = String(useRuntimeConfig(event).public.siteUrl || "").replace(/\/$/, "");
  const origin = getRequestURL(event).origin;
  try {
    const host = new URL(origin).hostname;
    const own = site ? new URL(site).hostname.replace(/^www\./, "") : "";
    const trusted =
      (own && (host === own || host === `www.${own}`)) ||
      host.endsWith(".vercel.app") ||
      host === "localhost" ||
      host === "127.0.0.1";
    return trusted ? origin : site || origin;
  } catch {
    return site || origin;
  }
}
