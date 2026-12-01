import type { StaffRole } from "~/utils/admin-routing";

/**
 * The signed-in staff member's role, for screens that show different things to different roles
 * (the server always checks again). Read from the shared "admin-me" state the sign-in keeps, so
 * admin slices don't need to import the shell slice.
 */
export function useAdminRole() {
  const me = useState<{ role: StaffRole } | null>("admin-me", () => null);
  return computed(() => me.value?.role ?? null);
}
