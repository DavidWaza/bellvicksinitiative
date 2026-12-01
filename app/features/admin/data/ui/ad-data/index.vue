<template>
  <div>
    <AdPageHeader eyebrow="Owners, admins and finance">
      Data &amp; privacy
      <template #lead
        >Download copies of the records, and carry out a person's request to delete their
        data.</template
      >
    </AdPageHeader>

    <!-- Exports -->
    <section class="mb-8 rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="export-h">
      <h2 id="export-h" class="font-display text-lg font-semibold text-forest-900">
        Download a copy
      </h2>
      <p class="mt-1 text-sm text-base-600">
        CSV files that open in Excel or Google Sheets. Keep them somewhere safe: they contain
        people's personal details. Each download is recorded in the activity log.
      </p>
      <ul role="list" class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <li
          v-for="e in exports"
          :key="e.kind"
          class="flex flex-col gap-2 rounded-xl border border-base-150 p-4"
        >
          <p class="font-bold">{{ e.label }}</p>
          <p class="text-sm text-base-600">{{ e.detail }}</p>
          <a
            :href="`/api/admin/export/${e.kind}`"
            download
            class="mt-auto inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-base-150 px-4 text-sm font-bold text-forest-500 hover:border-forest-500 hover:bg-forest-50"
          >
            <NIcon name="upload" class="rotate-180" /> Download CSV
          </a>
        </li>
      </ul>
    </section>

    <!-- Privacy requests -->
    <section
      v-if="canErase"
      class="rounded-2xl bg-base-0 p-5 shadow-soft"
      aria-labelledby="erase-h"
    >
      <h2 id="erase-h" class="font-display text-lg font-semibold text-forest-900">
        Delete a person's data
      </h2>
      <p class="mt-1 text-sm text-base-600">
        When someone asks us to delete their data. Their messages, questionnaires, applications,
        item offers, newsletter subscription and emails are deleted, with their children's photos.
        Paid orders and gifts are <strong>kept for the accounts</strong>, but their name, email,
        phone, address and the children's details are removed. This can't be undone. Payment records
        also exist in Paystack's own dashboard.
      </p>
      <form class="mt-4 flex flex-wrap items-end gap-3" novalidate @submit.prevent="onLookUp">
        <NField v-slot="f" label="Their email address" class="min-w-72 flex-1">
          <NInput :id="f.id" v-model="email" type="email" autocomplete="off" />
        </NField>
        <NButton
          type="submit"
          size="sm"
          variant="ghost"
          color="brand"
          :disabled="looking || !email.trim()"
        >
          <NIcon name="search" /> Find their data
        </NButton>
      </form>

      <div v-if="found" class="mt-5 rounded-xl border border-base-150 p-4">
        <p class="font-bold">What we hold for {{ found.email }}</p>
        <dl class="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div v-for="[label, n] in rows" :key="label" class="flex justify-between gap-2">
            <dt class="text-base-600">{{ label }}</dt>
            <dd class="font-bold">{{ n }}</dd>
          </div>
        </dl>
        <p v-if="!total" class="mt-3 text-sm text-base-600">Nothing found for this address.</p>
        <form
          v-else
          class="mt-4 grid gap-3 rounded-xl bg-red-50 p-4"
          novalidate
          @submit.prevent="onErase"
        >
          <NField v-slot="f" label="Type the email address again to confirm" class="max-w-md">
            <NInput :id="f.id" v-model="confirmText" type="email" autocomplete="off" />
          </NField>
          <div>
            <NButton
              type="submit"
              size="sm"
              color="danger"
              :disabled="erasing || confirmText.trim().toLowerCase() !== found.email"
            >
              <NIcon name="trash" /> Delete this person's data
            </NButton>
          </div>
        </form>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ERASERS, EXPORTS } from "../../domain/exports";

const role = useAdminRole();
const exports = computed(() =>
  EXPORTS.filter((e) => role.value && (e.roles as readonly string[]).includes(role.value)),
);
const canErase = computed(() => Boolean(role.value && ERASERS.includes(role.value)));

const { found, looking, lookUp, clear, erasing, erase } = useAdminData();
const email = ref("");
const confirmText = ref("");
const rows = computed(() =>
  found.value
    ? ([
        ["Orders", found.value.orders],
        ["Donations", found.value.donations],
        ["Form messages", found.value.forms],
        ["Questionnaires", found.value.questionnaires],
        ["Item offers", found.value.itemOffers],
        ["Applications", found.value.applications],
        ["Newsletter", found.value.newsletter],
        ["Emails sent", found.value.emails],
      ] as const)
    : [],
);
const total = computed(() => rows.value.reduce((n, [, v]) => n + v, 0));

async function onLookUp() {
  confirmText.value = "";
  try {
    await lookUp(email.value);
  } catch (e) {
    push.error({ title: "Couldn't look that up", message: e instanceof Error ? e.message : "" });
  }
}
async function onErase() {
  if (!found.value) return;
  try {
    const done = await erase(found.value.email, confirmText.value);
    push.success({
      title: "Data deleted",
      message: `${done.forms ?? 0} messages, ${done.questionnaires ?? 0} questionnaires and ${done.files ?? 0} files deleted; ${done.orders ?? 0} orders and ${done.donations ?? 0} gifts kept without personal details.`,
    });
    clear();
    email.value = "";
    confirmText.value = "";
  } catch (e) {
    push.error({ title: "Couldn't delete the data", message: e instanceof Error ? e.message : "" });
  }
}
</script>
