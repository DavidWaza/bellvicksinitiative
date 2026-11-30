<template>
  <div>
    <AdPageHeader eyebrow="Owners and admins">
      Activity
      <template #lead
        >Every change made in the admin (it can't be edited or deleted), and the latest
        emails.</template
      >
    </AdPageHeader>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading" class="text-sm text-base-550">Loading…</p>

    <div v-else class="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section class="rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="audit-h">
        <h2 id="audit-h" class="font-display text-lg font-semibold text-forest-900">Changes</h2>
        <p v-if="!entries.length" class="mt-2 text-sm text-base-550">No changes yet.</p>
        <ol v-else role="list" class="mt-3 divide-y divide-base-100">
          <li v-for="e in entries" :key="e.id" class="py-2 text-sm">
            <p>
              <span class="font-bold">{{ e.actor_email ?? "System" }}</span>
              {{ ACTION_LABELS[e.action] ?? e.action }}
              <span class="font-mono text-xs">{{ e.entity_id }}</span>
              <template v-if="change(e)">: {{ change(e) }}</template>
            </p>
            <p class="text-xs text-base-550">{{ formatDisplayDateTime(e.at) }}</p>
          </li>
        </ol>
        <AdLoadMore
          :has-more="hasMore"
          :loading="loadingMore"
          :count="entries.length"
          @more="loadMore"
        />
      </section>

      <section class="rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="emails-h">
        <h2 id="emails-h" class="font-display text-lg font-semibold text-forest-900">
          Latest emails
        </h2>
        <p v-if="!emails.length" class="mt-2 text-sm text-base-550">No emails yet.</p>
        <ul v-else role="list" class="mt-3 divide-y divide-base-100">
          <li v-for="(m, i) in emails" :key="i" class="py-2 text-sm">
            <p class="flex flex-wrap items-center gap-2">
              <AdStatusBadge
                :label="m.status"
                :tone="
                  m.status === 'failed' || m.status === 'bounced'
                    ? 'coral'
                    : m.status === 'delayed'
                      ? 'sun'
                      : 'mint'
                "
              />
              <span class="font-bold">{{ m.inbox ? `Team: ${m.inbox}` : "Customer" }}</span>
            </p>
            <p class="mt-0.5">{{ m.subject }}</p>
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

<script setup lang="ts">
import { formatDisplayDateTime } from "~/utils/date-formatters";
import { ACTION_LABELS, type AuditEntry } from "../../domain/activity-types";

const { entries, emails, isLoading, error, hasMore, loadingMore, loadMore } = useAdminActivity();

/** "paid → shipped" for status changes. */
function change(e: AuditEntry): string {
  const before = (e.before ?? {}) as Record<string, unknown>;
  const after = (e.after ?? {}) as Record<string, unknown>;
  if (after.status && before.status) return `${String(before.status)} → ${String(after.status)}`;
  if (after.notes !== undefined) return "notes updated";
  return "";
}
</script>
