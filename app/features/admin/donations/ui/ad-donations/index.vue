<template>
  <div>
    <AdPageHeader eyebrow="Donations">
      Gifts and pledges
      <template #lead>
        One-off gifts are paid through Paystack. Pledges are promises the team follows up. Refunds
        are made in the Paystack dashboard, then recorded here.
      </template>
    </AdPageHeader>

    <div class="mb-4 grid gap-3 rounded-2xl bg-base-0 p-4 shadow-soft sm:grid-cols-2">
      <label class="grid gap-1 text-xs font-bold text-base-600">
        Status
        <NSelect v-model="status" :options="STATUS_OPTIONS" />
      </label>
      <label class="grid gap-1 text-xs font-bold text-base-600">
        Kind
        <NSelect v-model="kind" :options="KIND_OPTIONS" />
      </label>
    </div>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading" class="text-sm text-base-550">Loading…</p>
    <NEmptyState v-else-if="!donations.length" icon="heart" tone="coral" title="No donations here">
      Gifts and pledges from the Donate page appear here.
    </NEmptyState>

    <ul v-else role="list" :class="cn('grid gap-3 transition-opacity', isFetching && 'opacity-60')">
      <li v-for="d in donations" :key="d.reference" class="rounded-2xl bg-base-0 p-4 shadow-soft">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
          <AdStatusBadge
            :label="DONATION_STATUS_LABELS[d.status]"
            :tone="DONATION_STATUS_TONES[d.status]"
          />
          <span class="text-lg font-bold">{{
            formatMoney(d.amount_minor / 100, d.currency as Currency)
          }}</span>
          <span class="text-sm text-base-600">{{ DONATION_KIND_LABELS[d.kind] }}</span>
          <span class="ml-auto text-xs text-base-550">{{
            formatDisplayDateTime(d.created_at)
          }}</span>
        </div>
        <p class="mt-2 text-sm">
          <span class="font-bold">{{ d.donor_name }}</span> ·
          <a :href="`mailto:${d.donor_email}`" class="text-forest-500 underline">{{
            d.donor_email
          }}</a>
          · for {{ d.target.replaceAll("-", " ") }}
        </p>
        <p v-if="d.message" class="mt-1 text-sm whitespace-pre-wrap text-base-600">
          "{{ d.message }}"
        </p>
        <p class="mt-1 font-mono text-xs text-base-550">{{ d.reference }}</p>
        <div v-if="d.moves.length" class="mt-3 flex flex-wrap gap-2">
          <NButton
            v-for="to in d.moves"
            :key="to"
            size="sm"
            :variant="to === 'refunded' || to === 'lapsed' ? 'ghost' : 'solid'"
            :color="to === 'refunded' || to === 'lapsed' ? 'danger' : 'brand'"
            :disabled="moving"
            @click="onMove(d.reference, to)"
          >
            Mark {{ DONATION_STATUS_LABELS[to].toLowerCase() }}
          </NButton>
        </div>
      </li>
    </ul>
    <AdPagination
      v-model:page="page"
      v-model:page-size="pageSize"
      :total="total"
      :loading="isFetching"
      label="donations"
    />
  </div>
</template>

<script setup lang="ts">
import { formatDisplayDateTime } from "~/utils/date-formatters";
import { formatMoney, type Currency } from "~/utils/format-money";
import {
  DONATION_KIND_LABELS,
  DONATION_STATUS_LABELS,
  DONATION_STATUS_TONES,
  type DonationKind,
  type DonationStatus,
} from "../../domain/donation-status";
import type { DonationFilters } from "../../domain/donation-types";

const route = useRoute();
const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  ...Object.entries(DONATION_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];
const KIND_OPTIONS = [
  { value: "", label: "All kinds" },
  ...Object.entries(DONATION_KIND_LABELS).map(([value, label]) => ({ value, label })),
];
const status = ref(
  String(route.query.status ?? "") in DONATION_STATUS_LABELS ? String(route.query.status) : "",
);
const kind = ref("");
const filters = computed<DonationFilters>(() => ({
  status: status.value as DonationStatus | "",
  kind: kind.value as DonationKind | "",
}));
const { page, pageSize } = useAdminPaging(filters);
const { donations, total, servedPage, isLoading, isFetching, error, moving, moveTo } =
  useAdminDonations(
    computed(() => ({ ...filters.value, page: page.value, pageSize: pageSize.value })),
  );
useServedPage(page, servedPage);

async function onMove(reference: string, to: DonationStatus) {
  if (
    to === "refunded" &&
    !confirm("Only record a refund after you've made it in the Paystack dashboard. Continue?")
  )
    return;
  try {
    await moveTo(reference, to);
    push.success({ title: "Updated", message: DONATION_STATUS_LABELS[to] });
  } catch (e) {
    push.error({ title: "Couldn't update", message: e instanceof Error ? e.message : "" });
  }
}
</script>
