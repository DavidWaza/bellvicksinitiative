<template>
  <nav
    v-if="total > 0"
    :aria-label="`${label} pages`"
    class="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm"
  >
    <p class="text-base-600" aria-live="polite">
      Showing
      <strong>{{ first.toLocaleString("en-NG") }}–{{ last.toLocaleString("en-NG") }}</strong> of
      <strong>{{ total.toLocaleString("en-NG") }}</strong>
      {{ total === 1 ? label.replace(/s$/, "") : label }}
      <NIcon v-if="loading" name="spinner" class="ml-1 animate-spin text-base-550" />
    </p>

    <div class="flex flex-wrap items-center gap-3">
      <label class="flex items-center gap-2 text-xs font-bold text-base-600">
        Per page
        <select
          :value="pageSize"
          class="h-9 cursor-pointer rounded-lg border border-base-150 bg-base-0 px-2 text-sm font-normal text-base-900"
          @change="emit('update:pageSize', Number(($event.target as HTMLSelectElement).value))"
        >
          <option v-for="s in PAGE_SIZES" :key="s" :value="s">{{ s }}</option>
        </select>
      </label>

      <ul v-if="pages > 1" role="list" class="flex items-center gap-1">
        <li>
          <button
            type="button"
            :class="BTN"
            :disabled="page <= 1"
            aria-label="Previous page"
            @click="go(page - 1)"
          >
            <NIcon name="caretLeft" />
          </button>
        </li>
        <li v-for="(p, i) in shown" :key="i">
          <span v-if="p === 0" class="px-1 text-base-550" aria-hidden="true">…</span>
          <button
            v-else
            type="button"
            :class="
              cn(
                BTN,
                p === page && 'border-forest-500 bg-forest-500 text-base-0 hover:bg-forest-500',
              )
            "
            :aria-current="p === page ? 'page' : undefined"
            :aria-label="`Page ${p}`"
            @click="go(p)"
          >
            {{ p }}
          </button>
        </li>
        <li>
          <button
            type="button"
            :class="BTN"
            :disabled="page >= pages"
            aria-label="Next page"
            @click="go(page + 1)"
          >
            <NIcon name="caretRight" />
          </button>
        </li>
      </ul>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { PAGE_SIZES, pageCount } from "~/shared/paging";

/**
 * Page numbers for admin lists: "Showing 26–50 of 312", rows per page, previous / numbers / next.
 * Long runs collapse to 1 … 4 5 6 … 20. Pair with useAdminPaging (the page lives in the address).
 */
const props = withDefaults(
  defineProps<{
    page: number;
    pageSize: number;
    total: number;
    label?: string;
    loading?: boolean;
  }>(),
  { label: "items", loading: false },
);
const emit = defineEmits<{ "update:page": [page: number]; "update:pageSize": [size: number] }>();

const BTN =
  "grid h-9 min-w-9 cursor-pointer place-items-center rounded-lg border border-base-150 bg-base-0 px-2 font-bold text-forest-900 hover:bg-base-50 disabled:cursor-default disabled:opacity-40";

const pages = computed(() => pageCount(props.total, props.pageSize));
const first = computed(() => Math.min(props.total, (props.page - 1) * props.pageSize + 1));
const last = computed(() => Math.min(props.total, props.page * props.pageSize));

/** 1 … around the current page … last; 0 marks a gap. */
const shown = computed(() => {
  const n = pages.value;
  const p = props.page;
  const want = new Set([1, n, p - 1, p, p + 1].filter((x) => x >= 1 && x <= n));
  if (p <= 3) [2, 3, 4].forEach((x) => x <= n && want.add(x));
  if (p >= n - 2) [n - 1, n - 2, n - 3].forEach((x) => x >= 1 && want.add(x));
  const sorted = [...want].sort((a, b) => a - b);
  const out: number[] = [];
  for (const [i, x] of sorted.entries()) {
    if (i && x - sorted[i - 1]! > 1) out.push(0);
    out.push(x);
  }
  return out;
});

function go(p: number) {
  if (p >= 1 && p <= pages.value && p !== props.page) emit("update:page", p);
}
</script>
