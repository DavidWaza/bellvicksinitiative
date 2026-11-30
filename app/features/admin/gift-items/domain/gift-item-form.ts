import * as yup from "yup";
import type { IconName } from "~/utils/icons";
import type { Tone } from "~/utils/tones";

/**
 * "Give to a child" items as staff edit them (admin → Give to a child). One schema for the editor
 * and server/api/admin/gift-items. Prices in naira, stored in kobo. Items are switched off, never
 * deleted (past orders point at them). The "Full school kit" is worked out on the site from the
 * items that are on.
 */
export interface AdminGiftItem {
  id: string;
  slug: string;
  name: string;
  quantityText: string;
  priceNgn: number;
  blurb: string;
  icon: string;
  tone: string;
  active: boolean;
  sort: number;
}

/** DUPLICATED from features/site/shop/domain/gift-items.ts (GIFT_ICONS/GIFT_TONES): keep in step. */
export const GIFT_ICON_OPTIONS: { value: IconName; label: string }[] = [
  { value: "tshirt", label: "Clothes" },
  { value: "sneaker", label: "Shoes" },
  { value: "sock", label: "Socks" },
  { value: "backpack", label: "Bag" },
  { value: "notebook", label: "Notebook" },
  { value: "books", label: "Books" },
  { value: "book", label: "Book" },
  { value: "stationery", label: "Stationery" },
  { value: "tote", label: "Tote" },
  { value: "gift", label: "Gift" },
  { value: "package", label: "Parcel" },
  { value: "heart", label: "Heart" },
];
export const GIFT_TONE_OPTIONS: { value: Tone; label: string }[] = [
  { value: "sky", label: "Sky" },
  { value: "coral", label: "Coral" },
  { value: "lavender", label: "Lavender" },
  { value: "sun", label: "Sun" },
  { value: "mint", label: "Mint" },
  { value: "accent", label: "Orange" },
  { value: "forest", label: "Forest" },
];

export const giftItemSchema = yup.object({
  name: yup.string().trim().required("Give the item a name.").max(80),
  slug: yup
    .string()
    .trim()
    .required("Give the item a short code.")
    .max(60)
    .matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single dashes.")
    .notOneOf(["full-school-kit"], "That code is used by the full kit."),
  quantityText: yup.string().trim().max(40).default(""),
  priceNgn: yup
    .number()
    .typeError("Enter the price in naira.")
    .required("Enter the price in naira.")
    .min(100, "The price must be at least ₦100.")
    .max(5_000_000),
  blurb: yup.string().trim().max(200).default(""),
  icon: yup
    .string()
    .oneOf(
      GIFT_ICON_OPTIONS.map((o) => o.value),
      "Choose an icon.",
    )
    .required(),
  tone: yup
    .string()
    .oneOf(
      GIFT_TONE_OPTIONS.map((o) => o.value),
      "Choose a colour.",
    )
    .required(),
  active: yup.boolean().default(true),
  sort: yup.number().integer().min(0).max(1000).default(0),
});
export type GiftItemInput = yup.InferType<typeof giftItemSchema>;
