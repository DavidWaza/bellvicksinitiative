<template>
  <div>
    <AdPageHeader eyebrow="Overview">
      {{ overview?.name ? `Welcome, ${overview.name.split(" ")[0]}` : "Welcome" }}
      <template #lead>What needs attention today.</template>
    </AdPageHeader>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading || !overview" class="text-sm text-base-550">Loading…</p>

    <template v-else>
      <ul role="list" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <li v-if="show.orders.value">
          <ad-overview-card
            icon="package"
            tone="mint"
            label="Paid orders, last 7 days"
            :value="overview.ordersThisWeek"
            to="/admin/orders?status=paid"
          >
            {{ formatMoney((overview.revenueThisWeekKobo ?? 0) / 100) }} received
          </ad-overview-card>
        </li>
        <li v-if="show.make.value">
          <ad-overview-card
            icon="books"
            tone="sky"
            label="Storybooks to make"
            :value="overview.storybooksToMake"
            to="/admin/orders?status=paid"
          >
            Paid, not yet in production
          </ad-overview-card>
        </li>
        <li v-if="show.orders.value">
          <ad-overview-card
            icon="clock"
            tone="sun"
            label="Awaiting payment"
            :value="overview.awaitingPayment"
            to="/admin/orders?status=pending"
          >
            Checkouts not paid yet
          </ad-overview-card>
        </li>
        <li v-if="show.forms.value">
          <ad-overview-card
            icon="message"
            tone="lavender"
            label="New form submissions"
            :value="overview.newForms"
            to="/admin/forms?status=new"
          >
            Volunteers, mentors, partners, contact
          </ad-overview-card>
        </li>
        <li v-if="show.pledges.value">
          <ad-overview-card
            icon="heart"
            tone="coral"
            label="Pledges to follow up"
            :value="overview.pledgesToFollowUp"
            to="/admin/donations?status=pledged"
          >
            Promised gifts awaiting contact
          </ad-overview-card>
        </li>
        <li v-if="show.offers.value">
          <ad-overview-card
            icon="gift"
            tone="sun"
            label="Item offers to review"
            :value="offers ? offers.new + offers.reviewing : null"
            to="/admin/item-offers?status=new"
          >
            <template v-if="offers && offers.new + offers.reviewing"
              >{{ offers.new }} new, {{ offers.reviewing }} being reviewed</template
            >
            <template v-else>Donated goods offered to the shop</template>
          </ad-overview-card>
        </li>
        <li v-if="show.offers.value">
          <ad-overview-card
            icon="shop"
            tone="mint"
            label="Donated items to put on sale"
            :value="offers ? offers.accepted + offers.collected : null"
            :to="`/admin/item-offers?status=${offers && !offers.collected && offers.accepted ? 'accepted' : 'collected'}`"
          >
            <template v-if="offers && offers.accepted + offers.collected"
              >{{ offers.accepted }} to collect, {{ offers.collected }} ready to list</template
            >
            <template v-else>Accepted offers waiting for the shop</template>
          </ad-overview-card>
        </li>
        <li v-if="show.emails.value">
          <ad-overview-card
            icon="mail"
            :tone="overview.failedEmails ? 'coral' : 'mint'"
            label="Emails that failed"
            :value="overview.failedEmails"
            to="/admin/activity"
          >
            {{ overview.failedEmails ? "Check the activity log" : "All emails sent" }}
          </ad-overview-card>
        </li>
      </ul>

      <section
        v-if="show.orders.value && overview.recentOrders.length"
        class="mt-8 rounded-2xl bg-base-0 p-5 shadow-soft"
        aria-labelledby="recent-h"
      >
        <h2 id="recent-h" class="font-display text-lg font-semibold text-forest-900">
          Latest orders
        </h2>
        <ul role="list" class="mt-3 divide-y divide-base-100">
          <li
            v-for="o in overview.recentOrders"
            :key="o.reference"
            class="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
          >
            <NuxtLink
              :to="`/admin/orders/${o.reference}`"
              class="font-mono text-xs font-bold text-forest-500 hover:underline"
              >{{ o.reference }}</NuxtLink
            >
            <span>{{ o.customer_name }}</span>
            <span class="font-bold">{{ formatMoney(o.total_kobo / 100) }}</span>
            <span class="text-xs text-base-550">{{ formatDisplayDateTime(o.created_at) }}</span>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { formatDisplayDateTime } from "~/utils/date-formatters";
import { formatMoney } from "~/utils/format-money";

const { overview, isLoading, error, show } = useAdminOverview();
const offers = computed(() => overview.value?.itemOffers ?? null);
</script>
