import type { H3Event } from "h3";
import { toPage, toPageSize, type PageInfo } from "../../app/shared/paging";

/** ?page= and ?pageSize= (or custom names, for a screen with two lists). */
export function readPaging(event: H3Event, names = { page: "page", size: "pageSize" }) {
  const q = getQuery(event);
  return { page: toPage(q[names.page]), pageSize: toPageSize(q[names.size]) };
}

interface RangeResult<T> {
  data: T[] | null;
  count: number | null;
  error: { code?: string; message?: string } | null;
}

/**
 * Runs a list query for one page. `run(from, to)` must build the query afresh each time, with
 * `{ count: "exact" }` and `.range(from, to)`. If the page is past the end (rows were filtered or
 * removed since), it returns page 1 instead of an error.
 */
export async function runPaged<T>(
  run: (from: number, to: number) => PromiseLike<RangeResult<T>>,
  paging: { page: number; pageSize: number },
): Promise<{ rows: T[]; info: PageInfo; error: RangeResult<T>["error"] }> {
  const { pageSize } = paging;
  let page = paging.page;
  let res = await run((page - 1) * pageSize, page * pageSize - 1);
  // PostgREST answers "range not satisfiable" for an offset beyond the last row.
  if (res.error?.code === "PGRST103" || (!res.error && !res.data?.length && page > 1)) {
    page = 1;
    res = await run(0, pageSize - 1);
  }
  return {
    rows: res.data ?? [],
    info: { page, pageSize, total: res.count ?? 0 },
    error: res.error,
  };
}
