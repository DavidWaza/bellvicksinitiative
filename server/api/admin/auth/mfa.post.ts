/**
 * POST /api/admin/auth/mfa — step 2 of staff sign-in (two-factor, TOTP authenticator app).
 *   { action: "enroll" }                 first time: returns a QR code to scan (and the secret).
 *   { action: "verify", factorId, code } checks the 6-digit code; on success the session becomes
 *                                        fully signed in (aal2), which every admin route requires.
 * Needs the half-signed-in session from /login. Rate-limited per visitor.
 */
export default defineEventHandler(async (event) => {
  if (!dbEnabled()) return apiFail("The admin isn't connected to the database yet.");
  if (await tooManyAttempts(event)) return apiFail("Too many attempts. Please wait 15 minutes.");
  const session = await currentSession(event);
  if (!session) return apiFail("Your sign-in expired. Please start again.");

  const body = await readBody<{ action?: string; factorId?: string; code?: string }>(event).catch(
    () => null,
  );
  const client = authClient();
  const { error: sessionError } = await client.auth.setSession({
    access_token: session.accessToken,
    refresh_token: session.refreshToken,
  });
  if (sessionError) return apiFail("Your sign-in expired. Please start again.");

  if (body?.action === "enroll") {
    // Clear any half-finished setup, then start a new one.
    const { data: list } = await client.auth.mfa.listFactors();
    for (const f of list?.all ?? [])
      if (f.status === "unverified") await client.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await client.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `Bellvicks admin ${new Date().toISOString().slice(0, 10)}`,
      issuer: "Bellvicks Admin",
    });
    if (error || !data)
      return apiFail("We couldn't start the authenticator setup. Please try again.");
    return {
      status: true as const,
      message: "",
      data: { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret },
    };
  }

  if (body?.action === "verify") {
    const factorId = String(body.factorId ?? "");
    const code = String(body.code ?? "").replace(/\s+/g, "");
    if (!factorId || !/^\d{6}$/.test(code)) return apiFail("Enter the 6-digit code from your app.");
    const { data, error } = await client.auth.mfa.challengeAndVerify({ factorId, code });
    if (error || !data?.access_token) return apiFail("That code isn't right. Try the newest one.");
    setSessionCookies(event, data);
    return { status: true as const, message: "", data: { signedIn: true } };
  }

  return apiFail("Unknown action.");
});
