import type { UseMutationReturnType } from "@tanstack/vue-query";
import type { AdminMe, Enrolment, LoginNext } from "../domain/session-types";

/** The admin's sign-in service (our server: /api/admin/auth/*, /api/admin/me). */
export interface SessionServicePort {
  me: () => Promise<AdminMe>;
  login: (input: { email: string; password: string }) => Promise<LoginNext>;
  enroll: () => Promise<Enrolment>;
  verify: (input: { factorId: string; code: string }) => Promise<{ signedIn: true }>;
  logout: () => Promise<{ signedOut: true }>;
  requestReset: (email: string) => Promise<{ sent: true }>;
  setPassword: (input: {
    accessToken: string;
    refreshToken: string;
    password: string;
  }) => Promise<{ passwordSet: true }>;
}

type M<TIn, TOut> = () => UseMutationReturnType<TOut, Error, TIn, unknown>;

export interface SessionMutationPort {
  useLogin: M<{ email: string; password: string }, LoginNext>;
  useEnroll: M<void, Enrolment>;
  useVerify: M<{ factorId: string; code: string }, { signedIn: true }>;
  useLogout: M<void, { signedOut: true }>;
  useRequestReset: M<string, { sent: true }>;
  useSetPassword: M<
    { accessToken: string; refreshToken: string; password: string },
    { passwordSet: true }
  >;
}
