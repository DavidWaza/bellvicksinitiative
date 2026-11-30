/**
 * The site's settings (table `settings`, edited at /admin/settings). ONE list, read by the server
 * (server/utils/site-settings.ts), the admin and the public pages, so they always agree.
 *
 *   money   naira on screen, kobo in the database; -1 = "not set" (that thing can't be bought yet)
 *   count   a whole number within [min, max]
 *   email   an inbox address; empty = use the address set on Vercel (NUXT_*_EMAIL)
 *
 * Prices are read on the server at checkout, so a change applies to the next payment at once.
 * Public pages see the public subset (PublicSettings) within about a minute.
 */
type SettingKind = "money" | "count" | "email";

export interface SettingDef {
  key: string;
  kind: SettingKind;
  /** Used when the database has no row for it. */
  fallback: number | string;
  min?: number;
  max?: number;
  /** Only the owner may change it (where emails go is sensitive). */
  ownerOnly?: boolean;
}

/** Team inboxes that emails are routed to (server/utils/email.ts). */
export const INBOXES = [
  "storybook",
  "volunteer",
  "mentor",
  "partner",
  "donations",
  "shop",
  "contact",
] as const;
export type InboxName = (typeof INBOXES)[number];

export const SETTING_DEFS = [
  { key: "storybook.price_kobo", kind: "money", fallback: -1, min: 0, max: 1_000_000 },
  { key: "storybook.colouring_price_kobo", kind: "money", fallback: -1, min: 0, max: 1_000_000 },
  { key: "storybook.delivery_nigeria_kobo", kind: "money", fallback: -1, min: 0, max: 1_000_000 },
  { key: "storybook.delivery_abroad_kobo", kind: "money", fallback: -1, min: 0, max: 1_000_000 },
  { key: "storybook.delivery_days", kind: "count", fallback: 10, min: 1, max: 90 },
  { key: "storybook.covers_per_visitor", kind: "count", fallback: 3, min: 0, max: 20 },
  { key: "storybook.covers_per_day", kind: "count", fallback: 60, min: 0, max: 2000 },
  { key: "shop.delivery_kobo", kind: "money", fallback: -1, min: 0, max: 1_000_000 },
  ...INBOXES.map((inbox) => ({
    key: `email.inbox.${inbox}`,
    kind: "email" as const,
    fallback: "",
    ownerOnly: true,
  })),
] as const satisfies readonly SettingDef[];

export type SettingKey = (typeof SETTING_DEFS)[number]["key"];
export const settingDef = (key: string): SettingDef | undefined =>
  (SETTING_DEFS as readonly SettingDef[]).find((d) => d.key === key);

/** What the public pages need (no inbox addresses). Amounts in naira; -1 = not set. */
export interface PublicSettings {
  storybook: {
    bookPrice: number;
    colouringPrice: number;
    deliveryNigeria: number;
    deliveryInternational: number;
    deliveryDays: number;
  };
  shop: { deliveryNgn: number };
}

/** Values as stored (money in kobo), by key. */
export type SettingValues = Record<SettingKey, number | string>;

const naira = (kobo: unknown) => (Number(kobo) >= 0 ? Number(kobo) / 100 : -1);

export function toPublicSettings(v: SettingValues): PublicSettings {
  return {
    storybook: {
      bookPrice: naira(v["storybook.price_kobo"]),
      colouringPrice: naira(v["storybook.colouring_price_kobo"]),
      deliveryNigeria: naira(v["storybook.delivery_nigeria_kobo"]),
      deliveryInternational: naira(v["storybook.delivery_abroad_kobo"]),
      deliveryDays: Number(v["storybook.delivery_days"]) || 10,
    },
    shop: { deliveryNgn: naira(v["shop.delivery_kobo"]) },
  };
}

/**
 * Checks one value for its setting. Money comes in NAIRA ("" or null = not set) and goes out in
 * kobo. Returns the value to store, or an error message.
 */
export function parseSetting(
  def: SettingDef,
  raw: unknown,
): { value: number | string } | { error: string } {
  if (def.kind === "email") {
    const s = String(raw ?? "")
      .trim()
      .toLowerCase();
    if (s === "") return { value: "" };
    if (s.length > 200 || !/^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[a-z]{2,}$/.test(s))
      return { error: "Enter a valid email address, or leave it empty." };
    return { value: s };
  }
  if (def.kind === "money" && (raw === "" || raw === null || raw === undefined))
    return { value: -1 };
  const n = Number(raw);
  if (!Number.isFinite(n)) return { error: "Enter a number." };
  if (def.kind === "count" && !Number.isInteger(n)) return { error: "Enter a whole number." };
  if (def.min !== undefined && n < def.min)
    return { error: `The lowest allowed is ${def.min.toLocaleString("en-NG")}.` };
  if (def.max !== undefined && n > def.max)
    return { error: `The highest allowed is ${def.max.toLocaleString("en-NG")}.` };
  return { value: def.kind === "money" ? Math.round(n * 100) : n };
}
