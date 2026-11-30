import type { InboxName, SettingKey } from "~/shared/site-settings";

/**
 * How the Settings screen presents each setting (app/shared/site-settings.ts holds the rules).
 * Money is typed in naira; leaving a price empty means "not set": that thing can't be bought.
 */
export interface SettingField {
  key: SettingKey;
  label: string;
  hint: string;
  /** Shown after the box ("days", "per visitor"). */
  unit?: string;
}

export interface SettingGroup {
  id: string;
  title: string;
  lead: string;
  fields: SettingField[];
}

const INBOX_LABELS: Record<InboxName, { label: string; hint: string }> = {
  storybook: { label: "Storybook", hint: "Questionnaires and paid storybook orders." },
  shop: { label: "Giving Shop", hint: "Paid shop orders. Empty: the donations inbox." },
  donations: {
    label: "Donations",
    hint: "Gifts, pledges, item offers and Back to School sponsors.",
  },
  volunteer: { label: "Volunteers", hint: "Volunteer applications." },
  mentor: { label: "Mentors", hint: "Mentor applications." },
  partner: { label: "Partners", hint: "Partnership enquiries." },
  contact: { label: "Contact (main inbox)", hint: "Contact form, newsletter and everything else." },
};

export const SETTING_GROUPS: SettingGroup[] = [
  {
    id: "storybook",
    title: "Storybook",
    lead: "Prices in naira. Applies to the next checkout at once.",
    fields: [
      {
        key: "storybook.price_kobo",
        label: "Price per book",
        hint: "Empty: “price coming soon”, no orders.",
      },
      {
        key: "storybook.colouring_price_kobo",
        label: "Colouring book (per copy)",
        hint: "Empty: the colouring book isn't offered.",
      },
      {
        key: "storybook.delivery_nigeria_kobo",
        label: "Delivery in Nigeria",
        hint: "0 = free. Empty: can't be ordered for Nigeria.",
      },
      {
        key: "storybook.delivery_abroad_kobo",
        label: "Delivery abroad",
        hint: "0 = free. Empty: can't be ordered from abroad.",
      },
      {
        key: "storybook.delivery_days",
        label: "Arrives within",
        hint: "Told to customers in the receipt and on the confirmation page.",
        unit: "days",
      },
    ],
  },
  {
    id: "covers",
    title: "AI covers",
    lead: "Spending limits for the cartoon covers (each set is 3 images). 0 stops new covers.",
    fields: [
      {
        key: "storybook.covers_per_visitor",
        label: "Cover sets per visitor",
        hint: "Per day.",
        unit: "per day",
      },
      {
        key: "storybook.covers_per_day",
        label: "Cover sets for the whole site",
        hint: "Per day.",
        unit: "per day",
      },
    ],
  },
  {
    id: "shop",
    title: "The Giving Shop",
    lead: "Gifts for a child never pay delivery.",
    fields: [
      {
        key: "shop.delivery_kobo",
        label: "Delivery in Nigeria (“For yourself” orders)",
        hint: "Once per order. 0 = free. Empty: those items can't be bought yet.",
      },
    ],
  },
  {
    id: "inboxes",
    title: "Email inboxes",
    lead: "Where the website sends each kind of email. Empty uses the address set on Vercel. Only the owner can change these.",
    fields: (Object.keys(INBOX_LABELS) as InboxName[]).map((inbox) => ({
      key: `email.inbox.${inbox}` as SettingKey,
      ...INBOX_LABELS[inbox],
    })),
  },
];

/** What the Settings screen receives. */
export interface AdminSettings {
  /** Money in naira (null = not set), counts, inbox addresses ("" = Vercel's). */
  values: Record<SettingKey, number | string | null>;
  updated: Record<SettingKey, string | null>;
  inboxFallbacks: Record<InboxName, string>;
  canEditInboxes: boolean;
}
