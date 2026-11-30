import { useMutation } from "@tanstack/vue-query";
import type { SessionMutationPort, SessionServicePort } from "../ports/session.port";

export function useSessionMutationAdapter(service: SessionServicePort): SessionMutationPort {
  return {
    useLogin: () => useMutation({ mutationFn: (input) => service.login(input) }),
    useEnroll: () => useMutation({ mutationFn: () => service.enroll() }),
    useVerify: () => useMutation({ mutationFn: (input) => service.verify(input) }),
    useLogout: () => useMutation({ mutationFn: () => service.logout() }),
    useRequestReset: () => useMutation({ mutationFn: (email) => service.requestReset(email) }),
    useSetPassword: () => useMutation({ mutationFn: (input) => service.setPassword(input) }),
  };
}
