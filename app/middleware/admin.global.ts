import { ADMIN_PUBLIC_PATHS, canOpen, type StaffRole } from "~/utils/admin-routing";

/**
 * The admin's route gate (ARCHITECTURE §11, in its order):
 *   1. Public system routes (sitemap.xml, robots.txt) and EVERY public page are never touched:
 *      the gate only acts on /admin.
 *   2. Login and password-reset pages are open.
 *   3. Otherwise ask the server who is signed in (two-factor session required); not signed in →
 *      the login page, then back here.
 *   4. Signed in but the role doesn't cover this page → the overview.
 * The server enforces all of this again on every API call; this only decides what to show.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (to.path !== "/admin" && !to.path.startsWith("/admin/")) return;
  if (ADMIN_PUBLIC_PATHS.some((p) => to.path === p || to.path.startsWith(`${p}/`))) return;
  if (import.meta.server) return; // the admin renders in the browser only (routeRules ssr: false)

  const me = useState<{ email: string; name: string; role: StaffRole } | null>(
    "admin-me",
    () => null,
  );
  if (!me.value) {
    try {
      const res = await $fetch<{ status: boolean; data: typeof me.value }>("/api/admin/me", {
        credentials: "same-origin",
      });
      me.value = res.status ? res.data : null;
    } catch {
      me.value = null;
    }
  }
  if (!me.value) return navigateTo({ path: "/admin/login", query: { next: to.fullPath } });
  if (!canOpen(to.path, me.value.role)) return navigateTo("/admin");
});
