<template>
  <div>
    <AdPageHeader eyebrow="Content">
      Causes
      <template #lead>
        Add, edit and delete causes. Each cause's <strong>location</strong> feeds the location
        filter on the Causes page, and its focus area decides which "What we do" page lists it.
        Enter only <strong>real</strong> amounts raised and goals; figures left empty aren't shown.
        Changes appear within about a minute.
      </template>
      <template #actions>
        <NButton to="/causes" target="_blank" size="sm" variant="ghost" color="brand"
          >View causes <NIcon name="external"
        /></NButton>
      </template>
    </AdPageHeader>

    <div class="mb-4 grid gap-1">
      <AdWhere page="Causes page" place="the list of causes, filtered by location" to="/causes" />
      <AdWhere
        page="Homepage"
        place="“Support a cause today” (the first four shown, by order)"
        to="/#causes"
      />
      <AdWhere
        page="What we do"
        place="each focus area's page (“Support this work today”)"
        to="/what-we-do"
      />
      <AdWhere page="Donate page" place="the “Give to” list" to="/donate" />
    </div>

    <form
      class="mb-6 grid gap-4 rounded-2xl bg-base-0 p-5 shadow-soft"
      novalidate
      @submit.prevent="onCreate"
    >
      <h2 class="font-display text-lg font-semibold text-forest-900">Add a cause</h2>
      <div class="grid gap-4 md:grid-cols-2">
        <NField v-slot="f" label="Title" :error="newErrors.title">
          <NInput
            :id="f.id"
            v-model="draft.title"
            maxlength="120"
            placeholder="e.g. Books for children in Kubwa"
            :invalid="f.invalid"
          />
        </NField>
        <NField
          v-slot="f"
          label="Web address"
          :error="newErrors.slug"
          :hint="`bellvicksinitiative.org/causes/${draft.slug || '…'} (can't be changed later)`"
        >
          <NInput
            :id="f.id"
            v-model="draft.slug"
            maxlength="80"
            class="font-mono"
            :invalid="f.invalid"
            :aria-describedby="f.describedby"
            @input="slugTouched = true"
          />
        </NField>
        <NField v-slot="f" label="Location (town)" :error="newErrors.location">
          <NInput
            :id="f.id"
            v-model="draft.location"
            maxlength="60"
            list="cause-locations"
            placeholder="e.g. Kubwa"
            :invalid="f.invalid"
          />
        </NField>
        <NField v-slot="f" label="Focus area" :error="newErrors.focusArea">
          <NSelect :id="f.id" v-model="draft.focusArea" :options="FOCUS_AREA_OPTIONS" />
        </NField>
      </div>
      <datalist id="cause-locations">
        <option v-for="l in knownLocations" :key="l" :value="l" />
      </datalist>
      <div class="flex flex-wrap items-center gap-3">
        <NButton type="submit" size="sm" color="brand" :disabled="saving"
          ><NIcon name="plus" /> Add cause</NButton
        >
        <p class="text-sm text-base-600">
          It starts hidden: fill it in below, then tick "Show on the website".
        </p>
      </div>
    </form>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading" class="text-sm text-base-550">Loading…</p>
    <p
      v-else-if="!causes.length"
      class="rounded-2xl bg-base-0 p-5 text-sm text-base-600 shadow-soft"
    >
      No causes yet. Add the first one above.
    </p>
    <ul v-else role="list" class="grid gap-5">
      <li v-for="c in causes" :key="c.slug">
        <ad-content-causes-card
          :cause="c"
          :saving="saving"
          :locations="knownLocations"
          @save="(input) => onSave(c, input)"
          @remove="onRemove(c)"
        />
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { causeLocations, FOCUS_AREA_OPTIONS } from "~/shared/causes";
import { slugify } from "~/shared/slug";
import { causeCreateSchema, type CauseInput } from "../../domain/content-forms";
import type { AdminCause } from "../../domain/content-types";

const { causes, isLoading, error, saving, save, create, remove } = useAdminCauses();
const knownLocations = computed(() => causeLocations(causes.value));

const blank = () => ({ title: "", slug: "", location: "", focusArea: "education" });
const draft = reactive(blank());
const slugTouched = ref(false);
watch(
  () => draft.title,
  (t) => {
    if (!slugTouched.value) draft.slug = slugify(t);
  },
);
const newErrors = ref<Record<string, string>>({});

async function onCreate() {
  const checked = await checkForm(causeCreateSchema, draft);
  newErrors.value = "errors" in checked ? checked.errors : {};
  if (!("value" in checked)) return;
  try {
    await create(checked.value);
    push.success({
      title: `${checked.value.title} added`,
      message: "It's hidden for now. Fill it in, then tick “Show on the website”.",
    });
    Object.assign(draft, blank());
    slugTouched.value = false;
  } catch (e) {
    push.error({ title: "Couldn't add the cause", message: e instanceof Error ? e.message : "" });
  }
}

async function onSave(cause: AdminCause, input: CauseInput) {
  try {
    await save(cause.slug, input);
    push.success({
      title: `${input.title} saved`,
      message: input.published
        ? "The website updates within about a minute."
        : "It's saved but hidden from the website.",
    });
  } catch (e) {
    push.error({ title: "Couldn't save", message: e instanceof Error ? e.message : "" });
  }
}

async function onRemove(cause: AdminCause) {
  if (
    !window.confirm(
      `Delete “${cause.title}”? It disappears from the website and can't be brought back. (To take it down for a while, untick “Show on the website” instead.)`,
    )
  )
    return;
  try {
    await remove(cause.slug);
    push.success({ title: "Cause deleted", message: cause.title });
  } catch (e) {
    push.error({ title: "Couldn't delete", message: e instanceof Error ? e.message : "" });
  }
}
</script>
