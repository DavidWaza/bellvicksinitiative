<template>
  <div>
    <AdPageHeader eyebrow="The Giving Shop">
      Item offers
      <template #lead>
        Items people want to donate (from “Donate an item”). Review, accept, collect, then turn
        accepted items into products.
      </template>
    </AdPageHeader>

    <div class="mb-4 grid gap-3 rounded-2xl bg-base-0 p-4 shadow-soft sm:grid-cols-2">
      <label class="grid gap-1 text-xs font-bold text-base-600">
        Status
        <NSelect v-model="status" :options="STATUS_OPTIONS" />
      </label>
    </div>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading" class="text-sm text-base-550">Loading offers…</p>
    <NEmptyState v-else-if="!offers.length" icon="gift" tone="mint" title="No offers here">
      Offers from the shop's “Donate an item” page appear here.
    </NEmptyState>

    <ul v-else role="list" :class="cn('grid gap-3 transition-opacity', isFetching && 'opacity-60')">
      <li v-for="o in offers" :key="o.id" class="rounded-2xl bg-base-0 shadow-soft">
        <details class="group" @toggle="onOpen(o.id, o.notes)">
          <summary
            class="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 p-4 [&::-webkit-details-marker]:hidden"
          >
            <AdStatusBadge
              :label="OFFER_STATUS_LABELS[o.status]"
              :tone="OFFER_STATUS_TONES[o.status]"
            />
            <span class="font-bold">{{ o.itemName }}</span>
            <span class="text-sm text-base-600">from {{ o.contactName }}</span>
            <span class="font-mono text-xs text-base-550">{{ o.reference }}</span>
            <span class="ml-auto text-xs text-base-550">{{
              formatDisplayDateTime(o.createdAt)
            }}</span>
            <NIcon name="caretDown" class="transition-transform group-open:rotate-180" />
          </summary>

          <div
            class="grid gap-5 border-t border-base-100 p-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
          >
            <div>
              <!-- Photos and receipt (private, short-lived links) -->
              <ul v-if="o.files.length" role="list" class="mb-4 flex flex-wrap gap-3">
                <li v-for="(f, i) in o.files" :key="i">
                  <a
                    v-if="f.url"
                    :href="f.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="block"
                  >
                    <img
                      v-if="!f.isPdf"
                      :src="f.url"
                      :alt="`${FILE_LABELS[f.kind]} ${i + 1}`"
                      class="size-28 rounded-xl bg-base-100 object-cover"
                    />
                    <span
                      v-else
                      class="grid size-28 place-items-center rounded-xl bg-base-100 p-2 text-center text-xs font-bold"
                      >PDF: {{ FILE_LABELS[f.kind] }}</span
                    >
                  </a>
                  <p class="mt-1 text-center text-xs text-base-550">{{ FILE_LABELS[f.kind] }}</p>
                </li>
              </ul>
              <p v-if="o.files.length" class="-mt-2 mb-4 text-xs text-base-550">
                Private links that expire after 5 minutes; they refresh by themselves.
              </p>
              <dl class="grid gap-2 text-sm sm:grid-cols-[11rem_1fr]">
                <template v-for="(value, key) in o.payload" :key="key">
                  <dt class="font-bold text-base-600">{{ offerFieldLabel(String(key)) }}</dt>
                  <dd class="break-words whitespace-pre-wrap">{{ show(value) }}</dd>
                </template>
              </dl>
            </div>

            <div class="grid content-start gap-4">
              <div class="flex flex-wrap gap-2 text-sm">
                <NButton :to="whatsAppLink(o.whatsapp)" size="sm" variant="ghost" color="brand">
                  WhatsApp {{ o.contactName.split(" ")[0] }}
                </NButton>
                <NButton
                  v-if="o.email"
                  :to="`mailto:${o.email}`"
                  size="sm"
                  variant="ghost"
                  color="brand"
                  >Email</NButton
                >
              </div>

              <p
                v-if="o.status === 'declined' && o.declineReason"
                class="rounded-xl bg-coral-50 p-3 text-sm"
              >
                <strong>Declined:</strong> {{ o.declineReason }}
              </p>

              <!-- In the shop: link to the product -->
              <NButton v-if="o.productId" :to="`/admin/products/${o.productId}`" size="sm">
                Open the product <NIcon name="arrowRight" />
              </NButton>
              <div v-else-if="canConvert(o.status)" class="rounded-xl bg-mint-100 p-3 text-sm">
                <p>
                  Ready for the shop? This makes a <strong>draft</strong> product with the donor's
                  photos. You then set the price and publish it.
                </p>
                <NButton
                  size="sm"
                  color="brand"
                  class="mt-2"
                  :disabled="busy"
                  @click="onConvert(o.id)"
                >
                  <NIcon name="shop" /> Create product
                </NButton>
              </div>

              <!-- Moves -->
              <div v-if="offerMoves(o.status).length" class="flex flex-wrap gap-2">
                <template v-for="to in offerMoves(o.status)" :key="to">
                  <NButton
                    v-if="to !== 'declined'"
                    size="sm"
                    :variant="to === 'accepted' || to === 'collected' ? 'solid' : 'ghost'"
                    color="brand"
                    :disabled="busy"
                    @click="onMove(o.id, to)"
                  >
                    {{ OFFER_MOVE_LABELS[to] }}
                  </NButton>
                </template>
              </div>
              <div v-if="offerMoves(o.status).includes('declined')" class="grid gap-2">
                <NField
                  v-slot="f"
                  label="Reason, if declining"
                  optional
                  hint="For the team's records. Let the donor know yourself."
                >
                  <NInput
                    :id="f.id"
                    v-model="reasons[o.id]"
                    maxlength="500"
                    :aria-describedby="f.describedby"
                  />
                </NField>
                <NButton
                  size="sm"
                  variant="ghost"
                  color="danger"
                  class="justify-self-start"
                  :disabled="busy || !reasons[o.id]?.trim()"
                  @click="onMove(o.id, 'declined')"
                >
                  Decline
                </NButton>
              </div>

              <NField v-slot="f" label="Team notes">
                <NTextarea :id="f.id" v-model="notes[o.id]" :rows="2" />
              </NField>
              <NButton
                size="sm"
                color="brand"
                :disabled="busy || notes[o.id] === o.notes"
                @click="onNotes(o.id)"
              >
                Save notes
              </NButton>
            </div>
          </div>
        </details>
      </li>
    </ul>
    <AdPagination
      v-model:page="page"
      v-model:page-size="pageSize"
      :total="total"
      :loading="isFetching"
      label="offers"
    />
  </div>
</template>

<script setup lang="ts">
import { formatDisplayDateTime } from "~/utils/date-formatters";
import {
  canConvert,
  OFFER_MOVE_LABELS,
  OFFER_STATUS_LABELS,
  OFFER_STATUS_TONES,
  offerFieldLabel,
  offerMoves,
  type OfferFilters,
  type OfferStatus,
} from "../../domain/offer-status";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  ...Object.entries(OFFER_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];
const FILE_LABELS = { photo: "Photo", receipt: "Receipt", proof: "Proof" } as const;

const route = useRoute();
const status = ref(
  String(route.query.status ?? "") in OFFER_STATUS_LABELS ? String(route.query.status) : "",
);
const filters = computed<OfferFilters>(() => ({ status: status.value as OfferStatus | "" }));
const { page, pageSize } = useAdminPaging(filters);
const {
  offers,
  total,
  servedPage,
  isLoading,
  isFetching,
  error,
  busy,
  moveTo,
  saveNotes,
  makeProduct,
} = useAdminItemOffers(
  computed(() => ({ ...filters.value, page: page.value, pageSize: pageSize.value })),
);
useServedPage(page, servedPage);

const notes = reactive<Record<string, string>>({});
const reasons = reactive<Record<string, string>>({});
function onOpen(id: string, current: string) {
  if (notes[id] === undefined) notes[id] = current;
}
const show = (v: unknown) =>
  v === true
    ? "Yes"
    : v === false
      ? "No"
      : v === null || v === undefined || v === ""
        ? "—"
        : String(v);
/** wa.me wants digits only, with the country code (Nigerian numbers starting 0 get 234). */
function whatsAppLink(number: string) {
  let digits = number.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `234${digits.slice(1)}`;
  return `https://wa.me/${digits}`;
}

const fail = (title: string, e: unknown) =>
  push.error({ title, message: e instanceof Error ? e.message : "Please try again." });

async function onMove(id: string, to: OfferStatus) {
  try {
    await moveTo(id, to, to === "declined" ? reasons[id] : undefined);
    push.success({ title: "Updated", message: OFFER_STATUS_LABELS[to] });
  } catch (e) {
    fail("Couldn't update", e);
  }
}
async function onNotes(id: string) {
  try {
    await saveNotes(id, notes[id] ?? "");
    push.success({ title: "Notes saved", message: "" });
  } catch (e) {
    fail("Couldn't save notes", e);
  }
}
async function onConvert(id: string) {
  try {
    const { productId, photos } = await makeProduct(id);
    push.success({
      title: "Draft product created",
      message: `${photos} photo${photos === 1 ? "" : "s"} copied. Set the price, then put it in the shop.`,
    });
    await navigateTo(`/admin/products/${productId}`);
  } catch (e) {
    fail("Couldn't create the product", e);
  }
}
</script>
