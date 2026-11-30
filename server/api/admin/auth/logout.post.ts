/** POST /api/admin/auth/logout — ends the staff session where it's valid, and clears the cookies. */
export default defineEventHandler(async (event) => {
  const session = dbEnabled() ? await currentSession(event).catch(() => null) : null;
  if (session)
    await serviceClient()
      .auth.admin.signOut(session.accessToken)
      .catch(() => undefined);
  clearSessionCookies(event);
  return { status: true as const, message: "", data: { signedOut: true } };
});
