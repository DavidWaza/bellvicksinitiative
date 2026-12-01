<template>
  <form
    class="grid gap-4 rounded-2xl bg-base-0 p-5 shadow-soft"
    novalidate
    @submit.prevent="onSave"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-lg font-semibold text-forest-900">{{ cause.title }}</h2>
        <p class="text-sm text-base-600">
          {{ cause.location || "No location" }} ·
          <span class="font-mono">/causes/{{ cause.slug }}</span>
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <AdStatusBadge
          :label="cause.published ? 'On the website' : 'Hidden'"
          :tone="cause.published ? 'success' : 'attention'"
        />
        <AdStatusBadge
          :label="statusLabel"
          :tone="form.status ? (form.status === 'funded' ? 'success' : 'info') : 'neutral'"
        />
      </div>
    </div>

    <div class="grid gap-4 md:grid-cols-[2fr_2fr_2fr_1fr]">
      <NField v-slot="f" label="Location (town)" :error="errors.location">
        <NInput
          :id="f.id"
          v-model="form.location"
          maxlength="60"
          list="cause-locations"
          :invalid="f.invalid"
        />
      </NField>
      <NField v-slot="f" label="Focus area" :error="errors.focusArea">
        <NSelect :id="f.id" v-model="form.focusArea" :options="FOCUS_AREA_OPTIONS" />
      </NField>
      <NField v-slot="f" label="Tag (optional)" :error="errors.tag">
        <NInput
          :id="f.id"
          v-model="form.tag"
          maxlength="40"
          placeholder="e.g. SDG 2 · Zero Hunger"
          :invalid="f.invalid"
        />
      </NField>
      <NField v-slot="f" label="Order" :error="errors.position" hint="Lowest first.">
        <NInput
          :id="f.id"
          v-model="form.position"
          type="number"
          min="0"
          max="9999"
          step="1"
          inputmode="numeric"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
        />
      </NField>
    </div>

    <div class="grid gap-4 md:grid-cols-3">
      <NField v-slot="f" label="Status">
        <NSelect :id="f.id" v-model="form.status" :options="[...CAUSE_STATUS_OPTIONS]" />
      </NField>
      <NField v-slot="f" label="Amount raised (₦)" :error="errors.raisedNgn">
        <NInput
          :id="f.id"
          v-model="form.raisedNgn"
          type="number"
          min="0"
          step="1"
          inputmode="numeric"
          placeholder="Not shown"
          :invalid="f.invalid"
        />
      </NField>
      <NField v-slot="f" label="Goal (₦)" :error="errors.goalNgn">
        <NInput
          :id="f.id"
          v-model="form.goalNgn"
          type="number"
          min="1"
          step="1"
          inputmode="numeric"
          placeholder="Not shown"
          :invalid="f.invalid"
        />
      </NField>
    </div>
    <p v-if="errors._form" role="alert" class="-mt-2 text-sm font-medium text-red-600">
      {{ errors._form }}
    </p>
    <p v-else-if="progress !== null" class="-mt-2 text-sm text-base-600">
      The progress bar will show <strong>{{ progress }}%</strong> funded.
    </p>

    <details
      class="rounded-xl border border-base-100 p-3"
      :open="Boolean(errors.title || errors.summary) || undefined"
    >
      <summary class="cursor-pointer text-sm font-bold text-forest-500">Wording and photo</summary>
      <div class="mt-3 grid gap-4">
        <NField v-slot="f" label="Title" :error="errors.title">
          <NInput :id="f.id" v-model="form.title" maxlength="120" :invalid="f.invalid" />
        </NField>
        <NField
          v-slot="f"
          label="Summary"
          hint="One line, shown on the cause cards."
          :error="errors.summary"
        >
          <NInput
            :id="f.id"
            v-model="form.summary"
            maxlength="300"
            :invalid="f.invalid"
            :aria-describedby="f.describedby"
          />
        </NField>
        <NField v-slot="f" label="Description" hint="Leave a blank line between paragraphs.">
          <NTextarea
            :id="f.id"
            v-model="form.description"
            :rows="5"
            :aria-describedby="f.describedby"
          />
        </NField>
        <NField
          v-slot="f"
          label="What a gift goes towards"
          hint="One per line. Describe what it pays for, never invented amounts."
        >
          <NTextarea
            :id="f.id"
            v-model="form.supports"
            :rows="3"
            :aria-describedby="f.describedby"
          />
        </NField>
        <AdMediaPicker
          v-model="form.mediaId"
          :preview="cause.media"
          label="Photo (a stock stand-in shows until one is chosen)"
        />
      </div>
    </details>

    <label class="flex items-start gap-2 text-sm">
      <input v-model="form.published" type="checkbox" class="mt-0.5 size-5 accent-forest-500" />
      <span
        ><strong>Show on the website.</strong> Untick to take the cause down without deleting
        it.</span
      >
    </label>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <NButton type="submit" size="sm" color="brand" :disabled="saving"
        ><NIcon name="check" /> Save</NButton
      >
      <NButton
        type="button"
        size="sm"
        variant="ghost"
        color="danger"
        :disabled="saving"
        @click="emit('remove')"
        ><NIcon name="trash" /> Delete this cause</NButton
      >
    </div>
  </form>
</template>

<script setup lang="ts">
import { FOCUS_AREA_OPTIONS } from "~/shared/causes";
import { causeSchema, CAUSE_STATUS_OPTIONS, type CauseInput } from "../../domain/content-forms";
import type { AdminCause } from "../../domain/content-types";

const props = defineProps<{ cause: AdminCause; saving: boolean }>();
const emit = defineEmits<{ save: [input: CauseInput]; remove: [] }>();

const toForm = (c: AdminCause) => ({
  title: c.title,
  location: c.location,
  focusArea: c.focusArea,
  tag: c.tag,
  position: String(c.position),
  published: c.published,
  summary: c.summary,
  description: c.description,
  supports: c.supports,
  status: c.status,
  raisedNgn: c.raisedNgn === null ? "" : String(c.raisedNgn),
  goalNgn: c.goalNgn === null ? "" : String(c.goalNgn),
  mediaId: c.mediaId,
});
const form = reactive(toForm(props.cause));
watch(
  () => props.cause.updatedAt,
  () => Object.assign(form, toForm(props.cause)),
);

// "No status" rather than the select's "Not shown", which would read as the cause being hidden.
const statusLabel = computed(() =>
  form.status
    ? (CAUSE_STATUS_OPTIONS.find((o) => o.value === form.status)?.label ?? form.status)
    : "No status",
);
const progress = computed(() => {
  const raised = Number(form.raisedNgn);
  const goal = Number(form.goalNgn);
  return form.raisedNgn !== "" && form.goalNgn !== "" && goal > 0
    ? Math.min(100, Math.round((raised / goal) * 100))
    : null;
});

const errors = ref<Record<string, string>>({});
// The "both figures or neither" message goes as soon as the figures change, so the preview shows.
watch(
  () => [form.raisedNgn, form.goalNgn],
  () => {
    if (errors.value._form) errors.value = { ...errors.value, _form: "" };
  },
);
async function onSave() {
  const checked = await checkForm(causeSchema, form);
  errors.value = "errors" in checked ? checked.errors : {};
  if ("value" in checked) emit("save", checked.value);
}
</script>
