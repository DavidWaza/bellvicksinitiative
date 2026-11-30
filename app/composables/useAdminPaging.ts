import type { Ref, WatchSource } from "vue";
import { toPage, toPageSize } from "~/shared/paging";

/**
 * The page and page size of an admin list, kept in the address (?page=3&pageSize=50) so a reload,
 * the back button or a shared link keeps the place. Changing `resetOn` (the filters) goes back to
 * page 1. A screen with two lists passes different names for the second one.
 */
export function useAdminPaging(
  resetOn?: WatchSource,
  names: { page: string; size: string } = { page: "page", size: "pageSize" },
): { page: Ref<number>; pageSize: Ref<number> } {
  const route = useRoute();
  const router = useRouter();

  const write = (change: Record<string, string | undefined>) =>
    router.replace({ query: { ...route.query, ...change } });

  const page = computed({
    get: () => toPage(route.query[names.page]),
    set: (p: number) => void write({ [names.page]: p > 1 ? String(p) : undefined }),
  });
  const pageSize = computed({
    get: () => toPageSize(route.query[names.size]),
    set: (s: number) =>
      void write({
        [names.size]: s === toPageSize(undefined) ? undefined : String(s),
        [names.page]: undefined,
      }),
  });

  if (resetOn)
    watch(
      resetOn,
      () => {
        if (page.value !== 1) page.value = 1;
      },
      { deep: true },
    );

  return { page, pageSize };
}

/**
 * When the server answers with a different page than asked (the asked-for page no longer exists),
 * show the page it actually returned.
 */
export function useServedPage(asked: Ref<number>, served: Ref<number | undefined>) {
  watch(served, (p) => {
    if (p !== undefined && p !== asked.value) asked.value = p;
  });
}
