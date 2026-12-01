<template>
  <div>
    <AdPageHeader eyebrow="Get involved and contact">
      Forms
      <template #lead
        >Volunteers, mentors, partners, homepage sign-ups and contact messages.</template
      >
    </AdPageHeader>

    <div class="mb-4 grid gap-3 rounded-2xl bg-base-0 p-4 shadow-soft sm:grid-cols-2">
      <label class="grid gap-1 text-xs font-bold text-base-600">
        Form
        <NSelect v-model="form" :options="FORM_OPTIONS" />
      </label>
      <label class="grid gap-1 text-xs font-bold text-base-600">
        Status
        <NSelect v-model="status" :options="STATUS_OPTIONS" />
      </label>
    </div>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading" class="text-sm text-base-550">Loading…</p>
    <NEmptyState
      v-else-if="!submissions.length"
      icon="message"
      tone="lavender"
      title="Nothing here"
    >
      New submissions from the website's forms appear here.
    </NEmptyState>

    <ul v-else role="list" :class="cn('grid gap-3 transition-opacity', isFetching && 'opacity-60')">
      <li v-for="s in submissions" :key="s.id" class="rounded-2xl bg-base-0 shadow-soft">
        <details class="group" @toggle="onOpen(s.id, s.notes)">
          <summary
            class="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 p-4 [&::-webkit-details-marker]:hidden"
          >
            <AdStatusBadge
              :label="SUBMISSION_STATUS_LABELS[s.status]"
              :tone="SUBMISSION_STATUS_TONES[s.status]"
            />
            <span class="font-bold">{{ s.name || s.email }}</span>
            <span class="text-sm text-base-600">{{ FORM_LABELS[s.form] ?? s.form }}</span>
            <span class="ml-auto text-xs text-base-550">{{
              formatDisplayDateTime(s.created_at)
            }}</span>
            <NIcon name="caretDown" class="transition-transform group-open:rotate-180" />
          </summary>
          <div class="border-t border-base-100 p-4">
            <dl class="grid gap-2 text-sm sm:grid-cols-[12rem_1fr]">
              <template v-for="(value, key) in s.payload as Record<string, unknown>" :key="key">
                <dt class="font-bold text-base-600">{{ fieldLabel(String(key)) }}</dt>
                <dd class="break-words whitespace-pre-wrap">{{ show(value) }}</dd>
              </template>
            </dl>
            <p class="mt-3 text-sm">
              <a :href="`mailto:${s.email}`" class="font-bold text-forest-500 underline"
                >Reply by email</a
              >
            </p>
            <div class="mt-4 flex flex-wrap gap-2">
              <NButton
                v-for="st in nextStatuses(s.status)"
                :key="st"
                size="sm"
                :variant="st === 'approved' ? 'solid' : 'ghost'"
                :color="st === 'declined' ? 'danger' : 'brand'"
                :disabled="saving"
                @click="onStatus(s.id, st)"
              >
                Mark {{ SUBMISSION_STATUS_LABELS[st].toLowerCase() }}
              </NButton>
            </div>
            <NField v-slot="f" label="Team notes" class="mt-4">
              <NTextarea :id="f.id" v-model="notes[s.id]" :rows="2" />
            </NField>
            <NButton
              size="sm"
              color="brand"
              class="mt-2"
              :disabled="saving || notes[s.id] === s.notes"
              @click="onNotes(s.id)"
            >
              Save notes
            </NButton>
          </div>
        </details>
      </li>
    </ul>
    <AdPagination
      v-model:page="page"
      v-model:page-size="pageSize"
      :total="total"
      :loading="isFetching"
      label="submissions"
    />
  </div>
</template>

<script setup lang="ts">
import { formatDisplayDateTime } from "~/utils/date-formatters";
import {
  FORM_LABELS,
  fieldLabel,
  SUBMISSION_STATUS_LABELS,
  SUBMISSION_STATUS_TONES,
  type SubmissionStatus,
} from "../../domain/form-status";
import type { SubmissionFilters } from "../../domain/form-types";

const route = useRoute();
const FORM_OPTIONS = [
  { value: "", label: "All forms" },
  ...Object.entries(FORM_LABELS).map(([value, label]) => ({ value, label })),
];
const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  ...Object.entries(SUBMISSION_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];
const form = ref("");
const status = ref(
  String(route.query.status ?? "") in SUBMISSION_STATUS_LABELS ? String(route.query.status) : "",
);
const filters = computed<SubmissionFilters>(() => ({
  form: form.value,
  status: status.value as SubmissionStatus | "",
}));
const { page, pageSize } = useAdminPaging(filters);
const {
  submissions,
  total,
  servedPage,
  isLoading,
  isFetching,
  error,
  saving,
  setStatus,
  saveNotes,
} = useAdminForms(
  computed(() => ({ ...filters.value, page: page.value, pageSize: pageSize.value })),
);
useServedPage(page, servedPage);

const notes = reactive<Record<string, string>>({});
function onOpen(id: string, current: string) {
  if (notes[id] === undefined) notes[id] = current;
}
const nextStatuses = (s: SubmissionStatus) =>
  (Object.keys(SUBMISSION_STATUS_LABELS) as SubmissionStatus[]).filter(
    (x) => x !== s && x !== "new",
  );
const show = (v: unknown) =>
  v === true
    ? "Yes"
    : v === false
      ? "No"
      : v === null || v === undefined || v === ""
        ? "—"
        : String(v);

async function onStatus(id: string, st: SubmissionStatus) {
  try {
    await setStatus(id, st);
    push.success({ title: "Updated", message: SUBMISSION_STATUS_LABELS[st] });
  } catch (e) {
    push.error({ title: "Couldn't update", message: e instanceof Error ? e.message : "" });
  }
}
async function onNotes(id: string) {
  try {
    await saveNotes(id, notes[id] ?? "");
    push.success({ title: "Notes saved", message: "" });
  } catch (e) {
    push.error({ title: "Couldn't save notes", message: e instanceof Error ? e.message : "" });
  }
}
</script>
