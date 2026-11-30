<template>
  <div>
    <AdPageHeader eyebrow="The Giving Shop">
      Products
      <template #lead>
        Donated items for sale. Drafts stay hidden; "In the shop" items appear on the website within
        about a minute.
      </template>
      <template #actions>
        <NButton to="/admin/products/new" size="sm"> <NIcon name="plus" /> Add a product </NButton>
      </template>
    </AdPageHeader>

    <div class="mb-4 grid gap-3 rounded-2xl bg-base-0 p-4 shadow-soft sm:grid-cols-[1fr_2fr]">
      <label class="grid gap-1 text-xs font-bold text-base-600">
        Status
        <NSelect v-model="status" :options="STATUS_OPTIONS" />
      </label>
      <label class="grid gap-1 text-xs font-bold text-base-600">
        Search
        <NInput v-model="search" placeholder="Name or web address" type="search" />
      </label>
    </div>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading" class="text-sm text-base-550">Loading products…</p>
    <NEmptyState v-else-if="!products.length" icon="shop" tone="sun" title="No products here">
      {{
        status || debounced
          ? "Nothing matches these filters."
          : "Add the first donated item, or create one from an accepted item offer."
      }}
      <template #actions>
        <NButton to="/admin/products/new" size="sm"><NIcon name="plus" /> Add a product</NButton>
        <NButton to="/admin/item-offers" size="sm" variant="ghost" color="brand"
          >Item offers</NButton
        >
      </template>
    </NEmptyState>

    <div v-else class="overflow-x-auto rounded-2xl bg-base-0 shadow-soft">
      <table class="w-full min-w-176 text-left text-sm">
        <thead class="border-b border-base-150 text-xs tracking-wider text-base-550 uppercase">
          <tr>
            <th class="px-4 py-3"><span class="sr-only">Photo</span></th>
            <th class="px-4 py-3">Product</th>
            <th class="px-4 py-3">Category</th>
            <th class="px-4 py-3 text-right">Price</th>
            <th class="px-4 py-3 text-right">Stock</th>
            <th class="px-4 py-3">Status</th>
            <th class="px-4 py-3">Updated</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="p in products"
            :key="p.id"
            class="border-b border-base-100 last:border-0 hover:bg-base-50"
          >
            <td class="px-4 py-2">
              <img
                v-if="p.photo"
                :src="p.photo"
                alt=""
                class="size-12 rounded-xl bg-base-100 object-cover"
                loading="lazy"
              />
              <span
                v-else
                class="grid size-12 place-items-center rounded-xl bg-base-100 text-base-550"
              >
                <NIcon name="camera" />
              </span>
            </td>
            <td class="px-4 py-3">
              <NuxtLink
                :to="`/admin/products/${p.id}`"
                class="font-bold text-forest-500 underline-offset-4 hover:underline"
              >
                {{ p.name }}
              </NuxtLink>
              <p class="font-mono text-xs text-base-550">/shop/{{ p.slug }}</p>
            </td>
            <td class="px-4 py-3">{{ CATEGORY_LABELS[p.category] }}</td>
            <td class="px-4 py-3 text-right font-bold">
              {{ p.priceNgn ? formatMoney(p.priceNgn) : "Not set" }}
            </td>
            <td class="px-4 py-3 text-right">
              <span :class="p.stock === 0 ? 'font-bold text-coral-700' : ''">
                {{ p.stock === null ? "No limit" : p.stock === 0 ? "Sold out" : p.stock }}
              </span>
              <p v-if="p.reserved" class="text-xs text-base-550">{{ p.reserved }} in checkouts</p>
            </td>
            <td class="px-4 py-3">
              <AdStatusBadge
                :label="PUBLISH_STATUS_LABELS[p.status]"
                :tone="PUBLISH_STATUS_TONES[p.status]"
              />
            </td>
            <td class="px-4 py-3 text-xs whitespace-nowrap text-base-600">
              {{ formatDisplayDateTime(p.updatedAt) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <AdPagination
      v-if="products.length"
      v-model:page="page"
      v-model:page-size="pageSize"
      :total="total"
      :loading="isFetching"
      label="products"
    />
  </div>
</template>

<script setup lang="ts">
import { formatDisplayDateTime } from "~/utils/date-formatters";
import { formatMoney } from "~/utils/format-money";
import {
  CATEGORY_LABELS,
  PUBLISH_STATUS_LABELS,
  PUBLISH_STATUS_TONES,
  type PublishStatus,
} from "../../domain/product-form";
import type { ProductFilters } from "../../domain/product-types";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  ...Object.entries(PUBLISH_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];
const status = ref("");
const search = ref("");
/** Search waits for a pause in typing, so each keystroke isn't a request. */
const debounced = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;
watch(search, (v) => {
  clearTimeout(timer);
  timer = setTimeout(() => (debounced.value = v.trim()), 350);
});
const filters = computed<ProductFilters>(() => ({
  status: status.value as PublishStatus | "",
  q: debounced.value,
}));
const { page, pageSize } = useAdminPaging(filters);
const { products, total, servedPage, isLoading, isFetching, error } = useAdminProducts(
  computed(() => ({ ...filters.value, page: page.value, pageSize: pageSize.value })),
);
useServedPage(page, servedPage);
</script>
