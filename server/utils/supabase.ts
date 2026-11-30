import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../app/shared/database.types";

/** A client typed against the real schema (app/shared/database.types.ts, generated). */
export type Db = SupabaseClient<Database>;

/**
 * Supabase from the SERVER only (docs/backend-architecture.md §2, §9.4). The browser never talks
 * to Supabase directly: every read and write goes through our own server/api routes.
 *
 *   serviceClient()  the SERVICE ROLE: bypasses Row Level Security. Only for the public website's
 *                    own writes (orders, forms, webhooks) and scheduled jobs. Never for anything a
 *                    staff member asks for, and never imported into app/ code.
 *   userClient(jwt)  a staff member's own session: Row Level Security applies to every query.
 *
 * Off until NUXT_SUPABASE_URL and NUXT_SUPABASE_SERVICE_ROLE_KEY are set: `dbEnabled()` is then
 * false and the site keeps working exactly as before (email only), so it can be deployed safely
 * before the database exists.
 */

let service: Db | null = null;

/** True when the database is configured (URL + service-role key). */
export function dbEnabled(): boolean {
  const c = useRuntimeConfig();
  return Boolean(c.supabaseUrl && c.supabaseServiceRoleKey);
}

/** The service-role client (one per server instance; it holds no per-user state). */
export function serviceClient(): Db {
  if (!dbEnabled()) throw new Error("Supabase isn't configured");
  if (!service) {
    const c = useRuntimeConfig();
    service = createClient<Database>(String(c.supabaseUrl), String(c.supabaseServiceRoleKey), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { headers: { "x-client-info": "bellvicks-server" } },
    });
  }
  return service;
}

/** A client that acts AS the signed-in staff member (their access token), so RLS applies. */
export function userClient(accessToken: string): Db {
  const c = useRuntimeConfig();
  return createClient<Database>(String(c.supabaseUrl), String(c.supabaseAnonKey), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}
