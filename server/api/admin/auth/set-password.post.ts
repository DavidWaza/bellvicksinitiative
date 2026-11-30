/**
 * POST /api/admin/auth/set-password {accessToken, refreshToken, password} — finishes the link from
 * /reset (or a staff invitation): the tokens come from that link and only let this person set their
 * own password. Afterwards they sign in normally (password + authenticator code).
 */
export default defineEventHandler(async (event) => {
  if (!dbEnabled()) return apiFail("The admin isn't connected to the database yet.");
  if (await tooManyAttempts(event)) return apiFail("Too many attempts. Please wait 15 minutes.");
  const body = await readBody<{ accessToken?: string; refreshToken?: string; password?: string }>(
    event,
  ).catch(() => null);
  const password = String(body?.password ?? "");
  if (password.length < 12 || password.length > 128)
    return apiFail("Use at least 12 characters (a short sentence works well).");
  if (!body?.accessToken || !body.refreshToken)
    return apiFail("This link is incomplete or has expired. Please request a new one.");

  const client = authClient();
  const { error: sessionError } = await client.auth.setSession({
    access_token: String(body.accessToken),
    refresh_token: String(body.refreshToken),
  });
  if (sessionError) return apiFail("This link has expired. Please request a new one.");
  const { error } = await client.auth.updateUser({ password });
  if (error) return apiFail(error.message || "We couldn't set that password. Please try another.");
  await client.auth.signOut().catch(() => undefined);
  return { status: true as const, message: "", data: { passwordSet: true } };
});
