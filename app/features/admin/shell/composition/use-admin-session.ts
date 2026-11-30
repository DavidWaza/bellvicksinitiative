import { useSessionMutationAdapter } from "../adapters/session-mutation-adapter";
import useSessionApp from "../application/use-session-app";
import useSessionHttpAdapter from "../infrastructure/services/session-http-adapter";

/** Composition root for staff sign-in (our server: /api/admin/auth/*). */
export default function useAdminSession() {
  const service = useSessionHttpAdapter();
  return useSessionApp({ deps: { service, mutationPort: useSessionMutationAdapter(service) } });
}
