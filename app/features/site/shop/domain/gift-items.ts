import type { IconName } from "~/utils/icons";
import type { Tone } from "~/utils/tones";

/**
 * "GIVE TO A CHILD": the second store. Here you don't buy for yourself: you PICK an item, PAY for
 * it, and it is DONATED to a child. Items and costs are BGAI's own school-items list from the
 * Back to School "Sponsor's Application Form".
 *
 * Staff manage the live list in the admin (/admin/gift-items, table `gift_items`). GIFT_ITEMS
 * below is the same list as supabase/seed.sql, used only when the database isn't configured. It is
 * DUPLICATED from features/site/sponsorship/domain/sponsorship-forms.ts (SCHOOL_ITEMS), because
 * slices don't import each other: keep the lists in step.
 */
export interface GiftItem {
  /** Database id (absent for the built-in list). */
  id?: string;
  slug: string;
  name: string;
  /** What's in it, as printed on the form ("2 pairs"). */
  quantity?: string;
  /** Naira, per child. */
  price: number;
  /** What it means for the child. */
  blurb: string;
  icon: IconName;
  tone: Tone;
}

export const GIFT_ITEMS: GiftItem[] = [
  {
    slug: "school-uniform",
    name: "School uniform",
    quantity: "2 pairs",
    price: 5_000,
    blurb: "So a child can walk into class looking like everyone else.",
    icon: "tshirt",
    tone: "sky",
  },
  {
    slug: "school-shoes",
    name: "School shoes",
    quantity: "1 pair",
    price: 5_000,
    blurb: "Sturdy shoes for the walk to school and back.",
    icon: "sneaker",
    tone: "coral",
  },
  {
    slug: "school-socks",
    name: "School socks",
    quantity: "5 pairs",
    price: 2_000,
    blurb: "A fresh pair for every day of the school week.",
    icon: "sock",
    tone: "lavender",
  },
  {
    slug: "school-bag",
    name: "School bag",
    quantity: "1",
    price: 5_000,
    blurb: "Somewhere safe to carry books, lunch and dreams.",
    icon: "backpack",
    tone: "sun",
  },
  {
    slug: "school-notebooks",
    name: "School notebooks",
    price: 5_000,
    blurb: "Pages for lessons, homework and practice.",
    icon: "notebook",
    tone: "mint",
  },
  {
    slug: "school-textbooks",
    name: "School textbooks",
    price: 25_000,
    blurb: "The books a child needs to follow every lesson.",
    icon: "books",
    tone: "accent",
  },
];

const FULL_KIT_SLUG = "full-school-kit";

/** Every item for one child, as one gift (null when there are fewer than two items). */
export function fullKit(gifts: GiftItem[]): GiftItem | null {
  if (gifts.length < 2) return null;
  return {
    slug: FULL_KIT_SLUG,
    name: "Full school kit",
    price: gifts.reduce((sum, i) => sum + i.price, 0),
    blurb:
      `${gifts.map((g) => g.name.replace(/^School /i, "").toLowerCase()).join(", ")}: everything a child needs for school.`.replace(
        /^./,
        (c) => c.toUpperCase(),
      ),
    icon: "gift",
    tone: "coral",
  };
}

/** A gift by slug, the full kit included. */
export const giftBySlug = (gifts: GiftItem[], slug: string) =>
  slug === FULL_KIT_SLUG ? fullKit(gifts) : (gifts.find((g) => g.slug === slug) ?? null);

/**
 * Icons and colours staff may pick for a gift item in the admin. The database stores plain text,
 * so anything else is shown as GIFT_FALLBACK. DUPLICATED in features/admin/gift-items/domain.
 */
export const GIFT_ICONS = [
  "tshirt",
  "sneaker",
  "sock",
  "backpack",
  "notebook",
  "books",
  "book",
  "stationery",
  "tote",
  "gift",
  "package",
  "heart",
] as const satisfies readonly IconName[];
export const GIFT_TONES = [
  "sky",
  "coral",
  "lavender",
  "sun",
  "mint",
  "accent",
  "forest",
] as const satisfies readonly Tone[];
export const GIFT_FALLBACK = { icon: "gift", tone: "coral" } as const;
