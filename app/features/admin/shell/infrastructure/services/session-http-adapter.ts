import type { AdminMe, Enrolment, LoginNext } from "../../domain/session-types";
import type { SessionServicePort } from "../../ports/session.port";

/** REAL: our server's admin auth routes (it talks to Supabase Auth; the browser never does). */
export default function useSessionHttpAdapter(): SessionServicePort {
  const post = <T>(url: string, body: object = {}) => adminFetch<T>(url, { method: "POST", body });
  return {
    me: () => adminFetch<AdminMe>("/api/admin/me"),
    login: (input) => post<LoginNext>("/api/admin/auth/login", input),
    enroll: () => post<Enrolment>("/api/admin/auth/mfa", { action: "enroll" }),
    verify: (input) =>
      post<{ signedIn: true }>("/api/admin/auth/mfa", { action: "verify", ...input }),
    logout: () => post<{ signedOut: true }>("/api/admin/auth/logout"),
    requestReset: (email) => post<{ sent: true }>("/api/admin/auth/reset", { email }),
    setPassword: (input) => post<{ passwordSet: true }>("/api/admin/auth/set-password", input),
  };
}
