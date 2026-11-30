<template>
  <div>
    <AdPageHeader eyebrow="Storybook and Giving Shop">
      Orders
      <template #lead
        >Every checkout, newest first. Paid orders are confirmed with Paystack.</template
      >
    </AdPageHeader>

    <!-- Filters -->
    <div class="mb-4 grid gap-3 rounded-2xl bg-base-0 p-4 shadow-soft sm:grid-cols-[1fr_1fr_2fr]">
      <label class="grid gap-1 text-xs font-bold text-base-600">
        Status
        <NSelect v-model="status" :options="STATUS_OPTIONS" />
      </label>
      <label class="grid gap-1 text-xs font-bold text-base-600">
        Store
        <NSelect v-model="kind" :options="KIND_OPTIONS" />
      </label>
      <label class="grid gap-1 text-xs font-bold text-base-600">
        Search
        <NInput v-model="search" placeholder="Reference, name or email" type="search" />
      </label>
    </div>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading" class="text-sm text-base-550">Loading orders…</p>
    <NEmptyState v-else-if="!orders.length" icon="package" tone="sky" title="No orders yet">
      Orders appear here as soon as a customer starts checkout.
    </NEmptyState>

    <div
      v-else
      :class="
        cn(
          'overflow-x-auto rounded-2xl bg-base-0 shadow-soft transition-opacity',
          isFetching && 'opacity-60',
        )
      "
    >
      <table class="w-full min-w-176 text-left text-sm">
        <thead class="border-b border-base-150 text-xs tracking-wider text-base-550 uppercase">
          <tr>
            <th class="px-4 py-3">Reference</th>
            <th class="px-4 py-3">Store</th>
            <th class="px-4 py-3">Customer</th>
            <th class="px-4 py-3 text-right">Total</th>
            <th class="px-4 py-3">Status</th>
            <th class="px-4 py-3">Placed</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="o in orders"
            :key="o.reference"
            class="border-b border-base-100 last:border-0 hover:bg-base-50"
          >
            <td class="px-4 py-3 font-mono text-xs">
              <NuxtLink
                :to="`/admin/orders/${o.reference}`"
                class="font-bold text-forest-500 underline-offset-4 hover:underline"
              >
                {{ o.reference }}
              </NuxtLink>
            </td>
            <td class="px-4 py-3">{{ ORDER_KIND_LABELS[o.kind] }}</td>
            <td class="px-4 py-3">
              <p class="font-bold">{{ o.customer_name }}</p>
              <p class="text-xs text-base-550">{{ o.customer_email }}</p>
            </td>
            <td class="px-4 py-3 text-right font-bold">{{ formatMoney(o.total_kobo / 100) }}</td>
            <td class="px-4 py-3">
              <AdStatusBadge
                :label="ORDER_STATUS_LABELS[o.status]"
                :tone="ORDER_STATUS_TONES[o.status]"
              />
            </td>
            <td class="px-4 py-3 text-xs whitespace-nowrap text-base-600">
              {{ formatDisplayDateTime(o.created_at) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <AdPagination
      v-model:page="page"
      v-model:page-size="pageSize"
      :total="total"
      :loading="isFetching"
      label="orders"
    />
  </div>
</template>

<script setup lang="ts">
import { formatDisplayDateTime } from "~/utils/date-formatters";
import { formatMoney } from "~/utils/format-money";
import {
  ORDER_KIND_LABELS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONES,
  type OrderStatus,
} from "../../domain/order-status";
import type { OrderFilters } from "../../domain/order-types";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  ...Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];
const KIND_OPTIONS = [
  { value: "", label: "Both stores" },
  { value: "storybook", label: "Storybook" },
  { value: "shop", label: "Giving Shop" },
];

// The overview's cards link here with ?status=… already chosen.
const route = useRoute();
const status = ref(
  String(route.query.status ?? "") in ORDER_STATUS_LABELS ? String(route.query.status) : "",
);
const kind = ref("");
const search = ref("");
/** Search waits for a pause in typing, so each keystroke isn't a request. */
const debounced = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;
watch(search, (v) => {
  clearTimeout(timer);
  timer = setTimeout(() => (debounced.value = v.trim()), 350);
});

const filters = computed<OrderFilters>(() => ({
  status: status.value as OrderStatus | "",
  kind: kind.value as OrderFilters["kind"],
  q: debounced.value,
}));
const { page, pageSize } = useAdminPaging(filters);
const { orders, total, servedPage, isLoading, isFetching, error } = useAdminOrders(
  computed(() => ({ ...filters.value, page: page.value, pageSize: pageSize.value })),
);
useServedPage(page, servedPage);
</script>
