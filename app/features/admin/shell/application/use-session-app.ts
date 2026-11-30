import type { AdminMe } from "../domain/session-types";
import type { SessionMutationPort, SessionServicePort } from "../ports/session.port";

/**
 * Staff sign-in use cases: password → (first time: set up the authenticator) → 6-digit code →
 * signed in; sign out; set or reset a password. Keeps the signed-in person in `me` (shared with
 * the route gate, app/middleware/admin.global.ts).
 */
export default function useSessionApp(options: {
  deps: { service: SessionServicePort; mutationPort: SessionMutationPort };
}) {
  const { service, mutationPort } = options.deps;
  const me = useState<AdminMe | null>("admin-me", () => null);

  const login = mutationPort.useLogin();
  const enroll = mutationPort.useEnroll();
  const verify = mutationPort.useVerify();
  const logout = mutationPort.useLogout();
  const requestReset = mutationPort.useRequestReset();
  const setPassword = mutationPort.useSetPassword();

  async function finishSignIn(factorId: string, code: string): Promise<AdminMe> {
    await verify.mutateAsync({ factorId, code });
    me.value = await service.me();
    return me.value;
  }

  async function signOut() {
    try {
      await logout.mutateAsync();
    } finally {
      me.value = null;
    }
  }

  return {
    me,
    signIn: (email: string, password: string) => login.mutateAsync({ email, password }),
    startEnrolment: () => enroll.mutateAsync(),
    finishSignIn,
    signOut,
    requestReset: (email: string) => requestReset.mutateAsync(email),
    setPassword: (accessToken: string, refreshToken: string, password: string) =>
      setPassword.mutateAsync({ accessToken, refreshToken, password }),
    busy: computed(
      () =>
        login.isPending.value ||
        enroll.isPending.value ||
        verify.isPending.value ||
        requestReset.isPending.value ||
        setPassword.isPending.value,
    ),
  };
}
