/**
 * Page-numbered admin lists (shared by server/utils/paging.ts and the admin screens). Pages
 * start at 1. The server answers with the page it actually returned (it falls back to page 1
 * when the asked-for page no longer exists) and the total, so the screen can say
 * "Showing 26–50 of 312".
 */
export const PAGE_SIZES = [25, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
const DEFAULT_PAGE_SIZE: PageSize = 25;

export interface PageInfo {
  page: number;
  pageSize: number;
  total: number;
}

/** A page number from text (?page=3); anything odd becomes 1. */
export const toPage = (raw: unknown) => {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 100_000 ? n : 1;
};

/** A page size from text; anything not offered becomes the default. */
export const toPageSize = (raw: unknown): PageSize =>
  (PAGE_SIZES as readonly number[]).includes(Number(raw))
    ? (Number(raw) as PageSize)
    : DEFAULT_PAGE_SIZE;

export const pageCount = (total: number, pageSize: number) =>
  Math.max(1, Math.ceil(total / pageSize));

/** What a list screen asks for. */
export interface PageAsk {
  page: number;
  pageSize: number;
}
