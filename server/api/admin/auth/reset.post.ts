/**
 * POST /api/admin/auth/reset {email} — emails a "set or reset your password" link that opens
 * /admin/reset. Always answers the same way, so it never reveals whether an account exists.
 */
export default defineEventHandler(async (event) => {
  if (!dbEnabled()) return apiFail("The admin isn't connected to the database yet.");
  if (await tooManyAttempts(event)) return apiFail("Too many attempts. Please wait 15 minutes.");
  const body = await readBody<{ email?: unknown }>(event).catch(() => null);
  const email = String(body?.email ?? "")
    .trim()
    .toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254)
    await authClient()
      .auth.resetPasswordForEmail(email, { redirectTo: `${siteOrigin(event)}/admin/reset` })
      .catch(() => undefined);
  // The same answer whether or not the address has an account.
  return { status: true as const, message: "", data: { sent: true } };
});
