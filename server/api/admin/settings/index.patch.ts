import { parseSetting, settingDef } from "../../../../app/shared/site-settings";

/**
 * PATCH /api/admin/settings {values: {key: value}} — changes some settings (owner and admin).
 * Money arrives in naira ("" or null = not set). Only the owner may change email inboxes (the
 * database enforces the same). Every change is in the activity log. Checkout uses new prices at
 * once; public pages within about a minute.
 */
export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, ["owner", "admin"]);
  const body = await readBody<{ values?: Record<string, unknown> }>(event).catch(() => null);
  const sent = body?.values && typeof body.values === "object" ? body.values : {};
  const keys = Object.keys(sent);
  if (!keys.length) return apiFail("Nothing to change.");
  if (keys.length > 40) return apiFail("Too many changes at once.");

  const next: Record<string, number | string> = {};
  for (const key of keys) {
    const def = settingDef(key);
    if (!def) return apiFail("Unknown setting.");
    if (def.ownerOnly && staff.role !== "owner")
      return apiFail("Only the owner can change where emails go.");
    const parsed = parseSetting(def, sent[key]);
    if ("error" in parsed) return apiFail(parsed.error);
    next[key] = parsed.value;
  }

  const { data: current } = await staff.db.from("settings").select("key, value").in("key", keys);
  const before = Object.fromEntries((current ?? []).map((r) => [r.key, r.value]));
  const changed = keys.filter((k) => before[k] !== next[k]);
  if (!changed.length) return adminOk({ changed: [] as string[] });

  const now = new Date().toISOString();
  const { error } = await staff.db.from("settings").upsert(
    changed.map((key) => ({ key, value: next[key]!, updated_at: now, updated_by: staff.userId })),
    { onConflict: "key" },
  );
  if (error) return apiFail("We couldn't save the settings just now.");
  await audit(
    event,
    staff,
    "settings.update",
    "settings",
    changed.join(", ").slice(0, 300),
    Object.fromEntries(changed.map((k) => [k, before[k] ?? null])),
    Object.fromEntries(changed.map((k) => [k, next[k]])),
  );
  return adminOk({ changed });
});
