import { createClient } from "@supabase/supabase-js";
import type { H3Event } from "h3";
import type { Database } from "../../app/shared/database.types";

/**
 * Staff sessions for the admin (docs/backend-architecture.md §6). The browser never talks to
 * Supabase: our server signs staff in, and keeps their Supabase session in two httpOnly cookies
 * (scripts can't read them; SameSite=Strict, Secure on https). Every admin API route starts with
 * `requireStaff(event, roles)`, which:
 *   1. reads the session (refreshing it when the access token has expired),
 *   2. validates the token with Supabase,
 *   3. requires a two-factor session (aal2),
 *   4. loads the caller's staff row AS THEM (so RLS applies) and checks `active` and the role,
 *   5. for anything but GET, requires the request to come from our own site (CSRF).
 * The database checks the same things again on every query (private.has_role).
 */

export type StaffRole = Database["public"]["Enums"]["staff_role"];

export interface StaffSession {
  userId: string;
  email: string;
  name: string;
  role: StaffRole;
  /** A database client acting AS this staff member: RLS applies to everything it does. */
  db: Db;
}

const ACCESS = "bv_admin_at";
const REFRESH = "bv_admin_rt";

/** A Supabase Auth client with no stored session (one per request). */
export function authClient() {
  const c = useRuntimeConfig();
  return createClient<Database>(String(c.supabaseUrl), String(c.supabaseAnonKey), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

const secure = (event: H3Event) => getRequestURL(event).protocol === "https:";

export function setSessionCookies(
  event: H3Event,
  session: { access_token: string; refresh_token: string },
) {
  const base = { httpOnly: true, sameSite: "strict" as const, secure: secure(event), path: "/" };
  setCookie(event, ACCESS, session.access_token, { ...base, maxAge: 60 * 60 });
  // Staff stay signed in for at most 12 hours of inactivity.
  setCookie(event, REFRESH, session.refresh_token, { ...base, maxAge: 12 * 60 * 60 });
}

export function clearSessionCookies(event: H3Event) {
  deleteCookie(event, ACCESS, { path: "/" });
  deleteCookie(event, REFRESH, { path: "/" });
}

/** The current tokens, refreshed if the access token is missing or expired. */
export async function currentSession(
  event: H3Event,
): Promise<{ accessToken: string; refreshToken: string } | null> {
  const accessToken = getCookie(event, ACCESS);
  const refreshToken = getCookie(event, REFRESH);
  if (!refreshToken) return null;
  if (accessToken && !expiresSoon(accessToken)) return { accessToken, refreshToken };
  const { data, error } = await authClient().auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) {
    clearSessionCookies(event);
    return null;
  }
  setSessionCookies(event, data.session);
  return { accessToken: data.session.access_token, refreshToken: data.session.refresh_token };
}

/** Reads a claim from an access token that Supabase has ALREADY validated (never trust it before). */
function claims(token: string): Record<string, unknown> {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"));
  } catch {
    return {};
  }
}
const expiresSoon = (token: string) => Number(claims(token).exp ?? 0) * 1000 < Date.now() + 30_000;

/** Throws a 401/403 the admin turns into "please sign in" / "not allowed". */
function deny(status: 401 | 403, message: string): never {
  throw createError({
    statusCode: status,
    statusMessage: message,
    data: { status: false, message, data: null },
  });
}

/** Only for state-changing requests: they must come from our own pages. */
function sameOrigin(event: H3Event): boolean {
  const origin = getHeader(event, "origin");
  if (!origin) return getHeader(event, "sec-fetch-site") === "same-origin";
  try {
    return new URL(origin).host === getRequestHost(event, { xForwardedHost: true });
  } catch {
    return false;
  }
}

/**
 * The gate for every admin API route. `roles` lists who may call it (omit = any active staff).
 * Returns the staff member and a database client acting as them.
 */
export async function requireStaff(event: H3Event, roles?: StaffRole[]): Promise<StaffSession> {
  if (!dbEnabled()) deny(403, "The admin isn't connected to the database yet.");
  if (event.method !== "GET" && event.method !== "HEAD" && !sameOrigin(event))
    deny(403, "Request refused.");

  const session = await currentSession(event);
  if (!session) deny(401, "Please sign in.");

  const { data, error } = await authClient().auth.getUser(session.accessToken);
  if (error || !data.user) {
    clearSessionCookies(event);
    deny(401, "Please sign in again.");
  }
  if (claims(session.accessToken).aal !== "aal2")
    deny(401, "Please finish signing in with your code.");

  const db = userClient(session.accessToken);
  const { data: staff } = await db
    .from("staff")
    .select("email, full_name, role, active")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (!staff?.active) deny(403, "This account doesn't have access to the admin.");
  if (roles && !roles.includes(staff.role)) deny(403, "Your role doesn't have access to this.");

  return { userId: data.user.id, email: staff.email, name: staff.full_name, role: staff.role, db };
}

/** Records an admin action in the append-only audit log, as the staff member. */
export async function audit(
  event: H3Event,
  staff: StaffSession,
  action: string,
  entity: string,
  entityId: string,
  before: unknown,
  after: unknown,
) {
  const { error } = await staff.db.from("audit_log").insert({
    actor_id: staff.userId,
    actor_email: staff.email,
    action,
    entity,
    entity_id: entityId,
    before: (before ?? null) as never,
    after: (after ?? null) as never,
    ip: clientIp(event),
  });
  // oxlint-disable-next-line no-console
  if (error) console.error("[audit]", action, entity, entityId, error.message);
}

/** Sign-in attempts: at most 10 per visitor per 15 minutes (shared store, atomic). */
export async function tooManyAttempts(event: H3Event): Promise<boolean> {
  const window = Math.floor(Date.now() / 900_000);
  return (await kvIncr(`limit:adminauth:${clientIp(event)}:${window}`, 900)) > 10;
}

/** The standard success envelope for admin routes. */
export const adminOk = <T>(data: T) => ({ status: true as const, message: "", data });
