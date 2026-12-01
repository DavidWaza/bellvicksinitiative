import type { Database } from "~/shared/database.types";
import type { IconName } from "~/utils/icons";

/**
 * Who may open which admin pages (ARCHITECTURE §11: adding a role is a DATA change here, not a
 * change to the middleware). The server checks the same roles on every API call; this only keeps
 * people out of screens they couldn't use.
 */
export type StaffRole = Database["public"]["Enums"]["staff_role"];

export const ROLE_LABELS: Record<StaffRole, string> = {
  owner: "Owner",
  admin: "Admin",
  fulfilment: "Fulfilment",
  shop_manager: "Shop manager",
  finance: "Finance",
  content_editor: "Content editor",
  programmes: "Programmes",
};

export interface AdminNavItem {
  label: string;
  to: string;
  icon: IconName;
  roles: StaffRole[];
}

const EVERYONE: StaffRole[] = [
  "owner",
  "admin",
  "fulfilment",
  "shop_manager",
  "finance",
  "content_editor",
  "programmes",
];

export const ADMIN_NAV: AdminNavItem[] = [
  { label: "Overview", to: "/admin", icon: "impact", roles: EVERYONE },
  {
    label: "Orders",
    to: "/admin/orders",
    icon: "package",
    roles: ["owner", "admin", "fulfilment", "finance"],
  },
  {
    label: "Products",
    to: "/admin/products",
    icon: "shop",
    roles: ["owner", "admin", "shop_manager"],
  },
  {
    label: "Give to a child",
    to: "/admin/gift-items",
    icon: "backpack",
    roles: ["owner", "admin", "shop_manager"],
  },
  {
    label: "Item offers",
    to: "/admin/item-offers",
    icon: "gift",
    roles: ["owner", "admin", "shop_manager"],
  },
  {
    label: "Homepage",
    to: "/admin/content/home",
    icon: "mission",
    roles: ["owner", "admin", "content_editor"],
  },
  {
    label: "Causes",
    to: "/admin/content/causes",
    icon: "heart",
    roles: ["owner", "admin", "content_editor"],
  },
  {
    label: "News",
    to: "/admin/content/news",
    icon: "news",
    roles: ["owner", "admin", "content_editor"],
  },
  {
    label: "People",
    to: "/admin/content/people",
    icon: "community",
    roles: ["owner", "admin", "content_editor"],
  },
  {
    label: "Photos",
    to: "/admin/media",
    icon: "photo",
    roles: ["owner", "admin", "content_editor"],
  },
  {
    label: "Donations",
    to: "/admin/donations",
    icon: "heart",
    roles: ["owner", "admin", "finance"],
  },
  { label: "Forms", to: "/admin/forms", icon: "message", roles: ["owner", "admin", "programmes"] },
  {
    label: "Data & privacy",
    to: "/admin/data",
    icon: "privacy",
    roles: ["owner", "admin", "finance"],
  },
  { label: "Settings", to: "/admin/settings", icon: "sliders", roles: ["owner", "admin"] },
  { label: "Activity", to: "/admin/activity", icon: "accountable", roles: ["owner", "admin"] },
];

/** Pages that need no sign-in. */
export const ADMIN_PUBLIC_PATHS = ["/admin/login", "/admin/reset"];

/** May this role open `path`? The longest matching nav prefix decides. */
export function canOpen(path: string, role: StaffRole): boolean {
  const match = ADMIN_NAV.filter((n) => path === n.to || path.startsWith(`${n.to}/`)).sort(
    (a, b) => b.to.length - a.to.length,
  )[0];
  return match ? match.roles.includes(role) : true;
}
