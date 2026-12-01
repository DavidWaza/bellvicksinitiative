<template>
  <div>
    <AdPageHeader eyebrow="Owners and admins">
      Activity
      <template #lead>
        Every change made in the admin (it can't be edited or deleted), and every email the website
        sent.
      </template>
    </AdPageHeader>

    <div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <!-- Changes -->
      <section class="rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="audit-h">
        <h2 id="audit-h" class="font-display text-lg font-semibold text-forest-900">Changes</h2>
        <p v-if="entriesError" role="alert" class="mt-2 rounded-xl bg-coral-50 p-3 text-sm">
          {{ entriesError.message }}
        </p>
        <p v-else-if="entriesLoading" class="mt-2 text-sm text-base-550">Loading…</p>
        <p v-else-if="!entries.length" class="mt-2 text-sm text-base-550">No changes yet.</p>
        <ol
          v-else
          role="list"
          :class="
            cn('mt-3 divide-y divide-base-100 transition-opacity', entriesFetching && 'opacity-60')
          "
        >
          <li v-for="e in entries" :key="e.id" class="py-2 text-sm">
            <p>
              <span class="font-bold">{{ e.actor_email ?? "System" }}</span>
              {{ ACTION_LABELS[e.action] ?? e.action }}
              <span class="font-mono text-xs break-all">{{ e.entity_id }}</span>
              <template v-if="change(e)">: {{ change(e) }}</template>
            </p>
            <p class="text-xs text-base-550">{{ formatDisplayDateTime(e.at) }}</p>
          </li>
        </ol>
        <AdPagination
          v-model:page="changesPage"
          v-model:page-size="changesSize"
          :total="entriesTotal"
          :loading="entriesFetching"
          label="changes"
        />
      </section>

      <!-- Emails -->
      <section class="rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="emails-h">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <h2 id="emails-h" class="font-display text-lg font-semibold text-forest-900">Emails</h2>
          <label class="grid gap-1 text-xs font-bold text-base-600">
            Show
            <NSelect v-model="emailStatus" :options="EMAIL_FILTERS" class="w-52" />
          </label>
        </div>
        <p v-if="emailsError" role="alert" class="mt-2 rounded-xl bg-coral-50 p-3 text-sm">
          {{ emailsError.message }}
        </p>
        <p v-else-if="emailsLoading" class="mt-2 text-sm text-base-550">Loading…</p>
        <p v-else-if="!emails.length" class="mt-2 text-sm text-base-550">
          {{ emailStatus ? "No emails with this status." : "No emails yet." }}
        </p>
        <ul
          v-else
          role="list"
          :class="
            cn('mt-3 divide-y divide-base-100 transition-opacity', emailsFetching && 'opacity-60')
          "
        >
          <li v-for="m in emails" :key="m.id" class="py-2 text-sm">
            <p class="flex flex-wrap items-center gap-2">
              <AdStatusBadge :label="m.status" :tone="toneOf(m.status)" />
              <span class="font-bold">{{ m.inbox ? `Team: ${m.inbox}` : "Customer" }}</span>
              <span v-if="m.attempts > 1" class="text-xs text-base-550"
                >{{ m.attempts }} attempts</span
              >
            </p>
            <p class="mt-0.5">{{ m.subject }}</p>
            <p class="text-xs break-all text-base-550">
              {{ m.to_email }} · {{ formatDisplayDateTime(m.created_at) }}
            </p>
            <p v-if="m.last_error" class="text-xs text-red-600">{{ m.last_error }}</p>
          </li>
        </ul>
        <AdPagination
          v-model:page="emailsPageNo"
          v-model:page-size="emailsSize"
          :total="emailsTotal"
          :loading="emailsFetching"
          label="emails"
        />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatDisplayDateTime } from "~/utils/date-formatters";
import type { StatusTone } from "~/utils/status";
import { ACTION_LABELS, EMAIL_STATUS_LABELS, type AuditEntry } from "../../domain/activity-types";

const EMAIL_FILTERS = [
  { value: "", label: "All emails" },
  ...Object.entries(EMAIL_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

const route = useRoute();
const emailStatus = ref(
  String(route.query.emailStatus ?? "") in EMAIL_STATUS_LABELS
    ? String(route.query.emailStatus)
    : "",
);

// Two lists, two pagers, both kept in the address.
const { page: changesPage, pageSize: changesSize } = useAdminPaging();
const { page: emailsPageNo, pageSize: emailsSize } = useAdminPaging(emailStatus, {
  page: "emailPage",
  size: "emailPageSize",
});

const {
  entries,
  entriesTotal,
  entriesPage,
  entriesLoading,
  entriesFetching,
  entriesError,
  emails,
  emailsTotal,
  emailsPage,
  emailsLoading,
  emailsFetching,
  emailsError,
} = useAdminActivity(
  computed(() => ({ page: changesPage.value, pageSize: changesSize.value })),
  computed(() => ({
    page: emailsPageNo.value,
    pageSize: emailsSize.value,
    status: emailStatus.value,
  })),
);
useServedPage(changesPage, entriesPage);
useServedPage(emailsPageNo, emailsPage);

const toneOf = (s: string): StatusTone =>
  s === "failed" || s === "bounced"
    ? "danger"
    : s === "delayed" || s === "pending"
      ? "attention"
      : s === "delivered"
        ? "success"
        : "info";

/** "paid → shipped" for status changes. */
function change(e: AuditEntry): string {
  const before = (e.before ?? {}) as Record<string, unknown>;
  const after = (e.after ?? {}) as Record<string, unknown>;
  if (after.status && before.status) return `${String(before.status)} → ${String(after.status)}`;
  if (after.notes !== undefined) return "notes updated";
  return "";
}
</script>
