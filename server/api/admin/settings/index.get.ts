import { INBOXES, SETTING_DEFS, type InboxName } from "../../../../app/shared/site-settings";

/**
 * GET /api/admin/settings — every setting for the Settings screen (owner and admin). Money in
 * naira (null = not set). Inboxes show the Vercel address they fall back to when left empty.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, ["owner", "admin"]);
  const { data, error } = await staff.db
    .from("settings")
    .select("key, value, updated_at, updated_by")
    .in(
      "key",
      SETTING_DEFS.map((d) => d.key),
    );
  if (error) return apiFail("We couldn't load the settings just now.");
  const rows = new Map(data.map((r) => [r.key, r]));

  const values: Record<string, number | string | null> = {};
  const updated: Record<string, string | null> = {};
  for (const def of SETTING_DEFS) {
    const raw = rows.get(def.key)?.value ?? def.fallback;
    values[def.key] =
      def.kind === "money"
        ? Number(raw) >= 0
          ? Number(raw) / 100
          : null
        : (raw as number | string);
    updated[def.key] = rows.get(def.key)?.updated_at ?? null;
  }
  return adminOk({
    values,
    updated,
    inboxFallbacks: Object.fromEntries(INBOXES.map((i) => [i, envInbox(i)])) as Record<
      InboxName,
      string
    >,
    canEditInboxes: staff.role === "owner",
  });
});
