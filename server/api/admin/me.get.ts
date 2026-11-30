/** GET /api/admin/me — who is signed in (or 401). The admin's route gate reads this. */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event);
  return adminOk({ email: staff.email, name: staff.name, role: staff.role });
});
