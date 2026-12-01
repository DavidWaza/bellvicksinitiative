import type { StaffRole } from "~/utils/admin-routing";

/** The overview's numbers (null = not available to this role). */
export interface Overview {
  role: StaffRole;
  name: string;
  ordersThisWeek: number | null;
  revenueThisWeekKobo: number | null;
  storybooksToMake: number | null;
  awaitingPayment: number | null;
  newForms: number | null;
  pledgesToFollowUp: number | null;
  /** Item offers still needing someone, by stage (listed and declined ones are done). */
  itemOffers: { new: number; reviewing: number; accepted: number; collected: number } | null;
  failedEmails: number | null;
  recentOrders: {
    reference: string;
    kind: "storybook" | "shop";
    status: string;
    customer_name: string;
    total_kobo: number;
    created_at: string;
  }[];
}

/** Which cards each role sees (the server's rules decide the data; this decides the layout). */
export const OVERVIEW_CARDS: Record<
  "orders" | "make" | "forms" | "pledges" | "offers" | "emails",
  StaffRole[]
> = {
  orders: ["owner", "admin", "fulfilment", "finance"],
  make: ["owner", "admin", "fulfilment"],
  forms: ["owner", "admin", "programmes"],
  pledges: ["owner", "admin", "finance"],
  offers: ["owner", "admin", "shop_manager"],
  emails: ["owner", "admin"],
};
