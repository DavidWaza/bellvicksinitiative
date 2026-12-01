<template>
  <div>
    <NuxtLink
      to="/admin/orders"
      class="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-forest-500"
    >
      <NIcon name="arrowLeft" /> All orders
    </NuxtLink>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading || !detail" class="text-sm text-base-550">Loading the order…</p>

    <template v-else>
      <AdPageHeader :eyebrow="ORDER_KIND_LABELS[detail.order.kind]">
        <span class="font-mono text-xl md:text-2xl">{{ detail.order.reference }}</span>
        <template #lead>
          Placed {{ formatDisplayDateTime(detail.order.created_at) }}
          <template v-if="detail.order.paid_at">
            · paid {{ formatDisplayDateTime(detail.order.paid_at) }}</template
          >
        </template>
        <template #actions>
          <AdStatusBadge
            :label="ORDER_STATUS_LABELS[detail.order.status]"
            :tone="ORDER_STATUS_TONES[detail.order.status]"
          />
        </template>
      </AdPageHeader>

      <div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div class="grid gap-6">
          <!-- What was ordered -->
          <section class="rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="items-h">
            <h2 id="items-h" class="font-display text-lg font-semibold text-forest-900">Items</h2>
            <ul role="list" class="mt-3 divide-y divide-base-100">
              <li v-for="l in detail.lines" :key="l.id" class="py-3">
                <div class="flex items-start justify-between gap-3">
                  <p class="font-bold">
                    {{ l.quantity }}× {{ l.title }}
                    <span class="ml-1 text-xs font-normal text-base-550"
                      >({{ LINE_LABELS[l.line_kind] }})</span
                    >
                  </p>
                  <p class="shrink-0 font-bold">
                    {{ formatMoney((l.unit_kobo * l.quantity) / 100) }}
                  </p>
                </div>
                <p v-if="optionText(l.options)" class="text-sm text-base-600">
                  {{ optionText(l.options) }}
                </p>
                <dl
                  v-if="childOf(l)"
                  class="mt-2 grid gap-x-4 gap-y-1 rounded-xl bg-base-50 p-3 text-sm sm:grid-cols-2"
                >
                  <div>
                    <dt class="inline font-bold">Child:</dt>
                    <dd class="inline">
                      {{ childOf(l)!.name }}, {{ childOf(l)!.age }}, {{ childOf(l)!.gender }},
                      {{ childOf(l)!.eyeColour }} eyes
                    </dd>
                  </div>
                  <div>
                    <dt class="inline font-bold">From:</dt>
                    <dd class="inline">{{ childOf(l)!.from }}</dd>
                  </div>
                  <div v-if="childOf(l)!.dedication" class="sm:col-span-2">
                    <dt class="inline font-bold">Dedication:</dt>
                    <dd class="inline">{{ childOf(l)!.dedication }}</dd>
                  </div>
                  <div
                    v-for="(answer, key) in childOf(l)!.answers"
                    :key="key"
                    class="sm:col-span-2"
                  >
                    <dt class="inline font-bold">{{ ANSWER_LABELS[key] ?? key }}:</dt>
                    <dd class="inline">{{ answer }}</dd>
                  </div>
                </dl>
              </li>
            </ul>
            <dl class="mt-3 grid gap-1 border-t border-base-150 pt-3 text-sm">
              <div class="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{{ formatMoney(detail.order.subtotal_kobo / 100) }}</dd>
              </div>
              <div v-if="detail.order.extras_kobo" class="flex justify-between">
                <dt>Colouring books</dt>
                <dd>{{ formatMoney(detail.order.extras_kobo / 100) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt>Delivery</dt>
                <dd>
                  {{
                    detail.order.delivery_kobo
                      ? formatMoney(detail.order.delivery_kobo / 100)
                      : "None"
                  }}
                </dd>
              </div>
              <div class="flex justify-between text-base font-bold">
                <dt>Total</dt>
                <dd>{{ formatMoney(detail.order.total_kobo / 100) }}</dd>
              </div>
            </dl>
          </section>

          <!-- Photos and covers -->
          <section
            v-if="detail.files.length"
            class="rounded-2xl bg-base-0 p-5 shadow-soft"
            aria-labelledby="files-h"
          >
            <h2 id="files-h" class="font-display text-lg font-semibold text-forest-900">
              Photos and covers
            </h2>
            <p class="mt-1 text-xs text-base-550">
              Private. These links stop working after 5 minutes; reload the page for new ones.
            </p>
            <ul role="list" class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <li v-for="f in detail.files" :key="f.id">
                <a
                  :href="f.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="block overflow-hidden rounded-xl bg-base-100"
                >
                  <img
                    :src="f.url"
                    :alt="f.kind === 'cover' ? 'Book cover' : 'Child\'s photo'"
                    class="aspect-square w-full object-cover"
                  />
                </a>
                <p class="mt-1 text-xs text-base-600">
                  {{ f.kind === "cover" ? "Cover" : "Child's photo" }}
                </p>
              </li>
            </ul>
          </section>

          <!-- Timeline -->
          <section class="rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="timeline-h">
            <h2 id="timeline-h" class="font-display text-lg font-semibold text-forest-900">
              Timeline
            </h2>
            <ol role="list" class="mt-3 grid gap-2 text-sm">
              <li class="flex gap-3">
                <span class="w-36 shrink-0 text-xs text-base-550">{{
                  formatDisplayDateTime(detail.order.created_at)
                }}</span
                ><span>Checkout started</span>
              </li>
              <li v-for="(e, i) in detail.events" :key="i" class="flex gap-3">
                <span class="w-36 shrink-0 text-xs text-base-550">{{
                  formatDisplayDateTime(e.at)
                }}</span>
                <span>{{ e.note || e.type }}</span>
              </li>
            </ol>
          </section>
        </div>

        <div class="grid gap-6">
          <!-- Move it on -->
          <section
            v-if="detail.moves.length"
            class="rounded-2xl bg-base-0 p-5 shadow-soft"
            aria-labelledby="move-h"
          >
            <h2 id="move-h" class="font-display text-lg font-semibold text-forest-900">
              Update status
            </h2>
            <NField v-slot="f" label="Note (optional)" class="mt-3">
              <NTextarea
                :id="f.id"
                v-model="note"
                :rows="2"
                placeholder="e.g. Tracking number, courier, who collected"
              />
            </NField>
            <div class="mt-3 flex flex-wrap gap-2">
              <NButton
                v-for="to in detail.moves"
                :key="to"
                size="sm"
                :color="to === 'cancelled' || to === 'refunded' ? 'danger' : 'brand'"
                :variant="to === 'cancelled' || to === 'refunded' ? 'ghost' : 'solid'"
                :disabled="moving"
                @click="onMove(to)"
              >
                {{ MOVE_LABELS[to] ?? ORDER_STATUS_LABELS[to] }}
              </NButton>
            </div>
            <p v-if="confirming" role="alert" class="mt-3 rounded-xl bg-coral-50 p-3 text-sm">
              {{
                confirming === "refunded"
                  ? "Only record a refund after you've made it in the Paystack dashboard."
                  : "Cancel this order? This can't be undone."
              }}
              <button
                type="button"
                class="ml-1 font-bold underline"
                @click="onMove(confirming, true)"
              >
                Yes, mark it
              </button>
              <button type="button" class="ml-2 underline" @click="confirming = null">No</button>
            </p>
            <p v-if="moveError" role="alert" class="mt-2 text-sm font-medium text-red-600">
              {{ moveError }}
            </p>
          </section>

          <!-- Customer -->
          <section class="rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="customer-h">
            <h2 id="customer-h" class="font-display text-lg font-semibold text-forest-900">
              Customer
            </h2>
            <p class="mt-2 font-bold">{{ detail.order.customer_name }}</p>
            <p class="text-sm">
              <a
                :href="`mailto:${detail.order.customer_email}`"
                class="text-forest-500 underline"
                >{{ detail.order.customer_email }}</a
              >
            </p>
            <p v-if="detail.order.customer_phone" class="text-sm">
              {{ detail.order.customer_phone }}
            </p>
            <p v-if="address" class="mt-3 text-sm">
              <span class="font-bold">Deliver to:</span> {{ address }}
            </p>
            <p v-if="detail.order.notes" class="mt-2 text-sm">
              <span class="font-bold">Notes:</span> {{ detail.order.notes }}
            </p>
          </section>

          <!-- Emails -->
          <section
            v-if="detail.emails.length"
            class="rounded-2xl bg-base-0 p-5 shadow-soft"
            aria-labelledby="emails-h"
          >
            <h2 id="emails-h" class="font-display text-lg font-semibold text-forest-900">Emails</h2>
            <ul role="list" class="mt-2 grid gap-2 text-sm">
              <li v-for="(m, i) in detail.emails" :key="i">
                <p class="font-bold">
                  {{ m.inbox ? `Team (${m.inbox})` : "Customer receipt" }} · {{ m.status }}
                </p>
                <p class="text-xs text-base-550">
                  {{ m.to_email }} · {{ formatDisplayDateTime(m.created_at) }}
                </p>
                <p v-if="m.last_error" class="text-xs text-red-600">{{ m.last_error }}</p>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </template>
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
import type { ChildOnLine, OrderDetail } from "../../domain/order-types";

const route = useRoute();
const { detail, isLoading, error, moving, moveTo } = useAdminOrder(() => String(route.params.ref));

const LINE_LABELS = {
  storybook: "storybook",
  colouring: "colouring book",
  product: "item",
  gift: "gift for a child",
} as const;
/** The storybook questions' short names. DUPLICATED from the storybook slice's STORY_QUESTIONS. */
const ANSWER_LABELS: Record<string, string> = {
  activities: "Favourite activities",
  funny: "Something funny",
  food: "Favourite food",
  place: "Favourite place",
  other: "Other detail",
};
const MOVE_LABELS: Partial<Record<OrderStatus, string>> = {
  in_production: "Start production",
  shipped: "Mark shipped",
  delivered: "Mark delivered",
  given: "Mark given to children",
  refunded: "Record refund",
  cancelled: "Cancel order",
};

type Line = OrderDetail["lines"][number];
const childOf = (l: Line) =>
  l.line_kind === "storybook" && l.child ? (l.child as ChildOnLine) : null;
function optionText(options: unknown): string {
  const o = (options ?? {}) as Record<string, unknown>;
  return [o.colour, o.size && `Size ${o.size}`].filter(Boolean).join(" · ");
}
const address = computed(() => {
  const d = (detail.value?.order.delivery ?? {}) as Record<string, string>;
  return [d.address, d.city, d.state, d.postcode, d.country].filter(Boolean).join(", ");
});

const note = ref("");
const moveError = ref("");
const confirming = ref<OrderStatus | null>(null);
async function onMove(to: OrderStatus, confirmed = false) {
  moveError.value = "";
  if ((to === "cancelled" || to === "refunded") && !confirmed) {
    confirming.value = to;
    return;
  }
  confirming.value = null;
  try {
    await moveTo(to, note.value.trim());
    note.value = "";
    push.success({ title: "Order updated", message: ORDER_STATUS_LABELS[to] });
  } catch (e) {
    moveError.value = e instanceof Error ? e.message : "Couldn't update the order.";
  }
}
</script>
