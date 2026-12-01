/**
 * POST /api/admin/auth/login {email, password} — step 1 of staff sign-in. On success the session
 * is only half-signed-in (aal1): the admin then asks for the authenticator code (`step: "mfa"`),
 * or, the first time, sets the authenticator up (`step: "enroll"`). Rate-limited per visitor.
 */
export default defineEventHandler(async (event) => {
  if (!dbEnabled()) return apiFail("The admin isn't connected to the database yet.");
  if (await tooManyAttempts(event)) return apiFail("Too many attempts. Please wait 15 minutes.");

  const body = await readBody<{ email?: unknown; password?: unknown }>(event).catch(() => null);
  const email = String(body?.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(body?.password ?? "");
  if (!email || !password || email.length > 254 || password.length > 200)
    return apiFail("Enter your email and password.");

  const client = authClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) return apiFail("That email and password don't match.");

  // Only active staff get a session at all.
  const { data: staff } = await serviceClient()
    .from("staff")
    .select("active")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (!staff?.active) {
    await serviceClient()
      .auth.admin.signOut(data.session.access_token)
      .catch(() => undefined);
    return apiFail("This account doesn't have access to the admin.");
  }

  setSessionCookies(event, data.session);
  const { data: factors } = await client.auth.mfa.listFactors();
  const verified = (factors?.totp ?? []).filter((f) => f.status === "verified");
  return {
    status: true as const,
    message: "",
    data: verified[0]
      ? { step: "mfa" as const, factorId: verified[0].id }
      : { step: "enroll" as const, factorId: "" },
  };
});
