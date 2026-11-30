import type { PageInfo } from "~/shared/paging";
import type { ProductCategory, PublishStatus } from "./product-form";

/** One row of the products list. */
export interface AdminProductSummary {
  id: string;
  slug: string;
  name: string;
  status: PublishStatus;
  category: ProductCategory;
  priceNgn: number;
  /** First photo's public address, if any. */
  photo: string | null;
  /** Units in stock across options (null = at least one option has no limit). */
  stock: number | null;
  /** Units held by unpaid checkouts. */
  reserved: number;
  updatedAt: string;
}

export interface AdminProductImage {
  id: string;
  url: string;
  alt: string;
}

export interface AdminVariant {
  id: string;
  colour: string;
  colourHex: string;
  size: string;
  stock: number | null;
  reserved: number;
}

/** A product in the editor. */
export interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  status: PublishStatus;
  category: ProductCategory;
  priceNgn: number;
  summary: string;
  description: string;
  /** One per line. */
  details: string;
  badge: string;
  donorName: string;
  showDonor: boolean;
  sort: number;
  images: AdminProductImage[];
  variants: AdminVariant[];
  /** The item offer it came from, if any. */
  itemOffer: { id: string; reference: string } | null;
  /** Orders that include it (a product that's been sold is archived, not deleted). */
  orderCount: number;
  updatedAt: string;
}

export interface ProductFilters {
  status: PublishStatus | "";
  q: string;
}

export interface ProductPage extends PageInfo {
  products: AdminProductSummary[];
}
