import { ERASERS } from "../../../../app/features/admin/data/domain/exports";

/**
 * POST /api/admin/privacy/erase {email, confirm} — carries out a privacy request: the person's
 * data is deleted, and their paid orders and gifts are kept with the personal details removed
 * (public.erase_person, one transaction, which checks the role itself). `confirm` must repeat
 * the email. Their private files (children's photos, receipts, documents) are then removed from
 * Storage: the database function decided which, so the server's storage key only carries that out.
 * The activity log records who did it and how many records, never the email itself.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, ERASERS);
  const body = await readBody<{ email?: string; confirm?: string }>(event).catch(() => null);
  const email = String(body?.email ?? "")
    .trim()
    .toLowerCase();
  if (
    !email ||
    email !==
      String(body?.confirm ?? "")
        .trim()
        .toLowerCase()
  )
    return apiFail("Type the email address again to confirm.");

  const { data, error } = await staff.db.rpc("erase_person", { p_email: email });
  if (error)
    return apiFail(
      error.code === "22023"
        ? "Enter a valid email address."
        : "We couldn't delete the data just now.",
    );
  const result = (data ?? {}) as Record<string, unknown> & { paths?: string[] };
  const paths = (result.paths ?? []).filter((p) => typeof p === "string" && !p.includes(".."));
  let filesRemoved = 0;
  for (let i = 0; i < paths.length; i += 100) {
    const { data: removed } = await serviceClient()
      .storage.from("private-uploads")
      .remove(paths.slice(i, i + 100));
    filesRemoved += removed?.length ?? 0;
  }
  const { paths: _paths, ...counts } = result;
  await audit(event, staff, "privacy.erase", "person", hashEmail(email), null, {
    ...counts,
    files: filesRemoved,
  });
  return adminOk({ ...counts, files: filesRemoved });
});
