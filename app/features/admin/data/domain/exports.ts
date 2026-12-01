import type { Database } from "~/shared/database.types";

/**
 * What staff can download (admin → Data & privacy): a copy of the records as CSV, for Bellvicks'
 * own backups and accounts (docs/backend-architecture.md §11). Shared by the screen and
 * server/api/admin/export/[kind].get.ts, so both agree on who may download what.
 */
type StaffRole = Database["public"]["Enums"]["staff_role"];

export const EXPORTS = [
  {
    kind: "orders",
    label: "Orders",
    detail: "Storybook and shop orders, with what was ordered.",
    roles: ["owner", "admin", "finance"],
  },
  {
    kind: "donations",
    label: "Donations",
    detail: "Gifts and pledges.",
    roles: ["owner", "admin", "finance"],
  },
  {
    kind: "forms",
    label: "Form messages",
    detail: "Contact, volunteer, mentor and partner forms.",
    roles: ["owner", "admin"],
  },
  {
    kind: "applications",
    label: "Back to School applications",
    detail: "Sponsor and recipient applications.",
    roles: ["owner", "admin"],
  },
  {
    kind: "item-offers",
    label: "Item offers",
    detail: "Goods offered through “Donate an item”.",
    roles: ["owner", "admin"],
  },
  {
    kind: "newsletter",
    label: "Newsletter subscribers",
    detail: "Everyone signed up for updates.",
    roles: ["owner", "admin"],
  },
] as const satisfies readonly { kind: string; label: string; detail: string; roles: StaffRole[] }[];

export type ExportKind = (typeof EXPORTS)[number]["kind"];
export const exportFor = (kind: string) => EXPORTS.find((e) => e.kind === kind);

/** Who may delete a person's data (privacy requests). */
export const ERASERS: StaffRole[] = ["owner", "admin"];

/** What a privacy lookup found for one email address. */
export interface PersonRecords {
  email: string;
  orders: number;
  donations: number;
  forms: number;
  questionnaires: number;
  itemOffers: number;
  applications: number;
  newsletter: number;
  emails: number;
}
