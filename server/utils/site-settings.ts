import {
  SETTING_DEFS,
  toPublicSettings,
  type InboxName,
  type PublicSettings,
  type SettingValues,
} from "../../app/shared/site-settings";

/**
 * The site's settings, from the database (app/shared/site-settings.ts lists them).
 *
 *   readSettings()    as they are NOW: checkout, emails, the admin.
 *   publicSettings()  cached 30 s: GET /api/public/settings and the shop catalogue.
 *
 * A setting with no row uses its listed fallback. Without the database (or if it can't be read)
 * every setting uses its fallback: prices are then "not set", so nothing is charged at a wrong
 * price; emails still go to the Vercel inbox addresses.
 */
const FALLBACKS = Object.fromEntries(SETTING_DEFS.map((d) => [d.key, d.fallback])) as SettingValues;

export async function readSettings(): Promise<SettingValues> {
  if (!dbEnabled()) return { ...FALLBACKS };
  const { data, error } = await serviceClient()
    .from("settings")
    .select("key, value")
    .in(
      "key",
      SETTING_DEFS.map((d) => d.key),
    );
  if (error) throw error;
  const values = { ...FALLBACKS };
  for (const row of data) {
    const def = SETTING_DEFS.find((d) => d.key === row.key);
    if (!def) continue;
    if (def.kind === "email" && typeof row.value === "string") values[def.key] = row.value;
    else if (def.kind !== "email" && typeof row.value === "number") values[def.key] = row.value;
  }
  return values;
}

/** Settings, or every fallback (logged) when the database can't be read. */
export async function readSettingsSafe(): Promise<SettingValues> {
  try {
    return await readSettings();
  } catch (e) {
    // oxlint-disable-next-line no-console
    console.error("[settings]", e);
    return { ...FALLBACKS };
  }
}

const cachedSettings = defineCachedFunction(readSettings, {
  name: "site-settings",
  maxAge: 30,
  swr: true,
  getKey: () => "all",
});

/** For public pages: what they may see, cached 30 s. */
export async function publicSettings(): Promise<PublicSettings> {
  try {
    return toPublicSettings(await cachedSettings());
  } catch (e) {
    // oxlint-disable-next-line no-console
    console.error("[settings]", e);
    return toPublicSettings({ ...FALLBACKS });
  }
}

/** The address set on Vercel for an inbox (NUXT_*_EMAIL), "" when not set. */
export function envInbox(inbox: InboxName): string {
  const c = useRuntimeConfig();
  const byInbox: Record<InboxName, unknown> = {
    storybook: c.storybookEmail,
    volunteer: c.volunteerEmail,
    mentor: c.mentorEmail,
    partner: c.partnerEmail,
    donations: c.donationsEmail,
    shop: c.shopEmail || c.donationsEmail,
    contact: c.contactEmail,
  };
  return String(byInbox[inbox] || "");
}

/**
 * Where an inbox's emails go: the admin's setting, else the Vercel address, else the shop's
 * donations inbox (for "shop"), else the contact inbox (admin setting, then Vercel).
 */
function resolveInbox(inbox: InboxName, values: SettingValues): string {
  const set = (name: InboxName) => String(values[`email.inbox.${name}`] || "") || envInbox(name);
  return (
    set(inbox) ||
    (inbox === "shop" ? set("donations") : "") ||
    set("contact")
  );
}

/** Where an inbox's emails go right now. */
export async function inboxAddress(inbox: InboxName): Promise<string> {
  return resolveInbox(inbox, await readSettingsSafe());
}
