<template>
  <div>
    <AdPageHeader eyebrow="Content">
      Photos
      <template #lead>
        The website's photo library. Choose these photos for causes, news, the homepage story and
        the team.
        <strong>A photo of a child only appears once their guardian's consent is recorded.</strong>
      </template>
    </AdPageHeader>

    <!-- Add a photo -->
    <form
      class="mb-6 grid gap-4 rounded-2xl bg-base-0 p-5 shadow-soft md:grid-cols-[14rem_1fr]"
      novalidate
      @submit.prevent="onAdd"
    >
      <div>
        <label
          class="relative grid aspect-square cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-base-150 bg-base-50 text-sm font-bold text-forest-500 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-forest-500"
        >
          <img
            v-if="preview"
            :src="preview"
            alt=""
            class="absolute inset-0 size-full object-cover"
          />
          <span v-else class="flex flex-col items-center gap-2"
            ><NIcon name="upload" size="1.75rem" /> Choose a photo</span
          >
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="sr-only"
            @change="onPick"
          />
        </label>
        <p v-if="addErrors.photo" class="mt-1 text-sm text-red-600">{{ addErrors.photo }}</p>
      </div>
      <div class="grid content-start gap-3">
        <h2 class="font-display text-lg font-semibold text-forest-900">Add a photo</h2>
        <ad-media-details v-model="draft" :errors="addErrors" />
        <div>
          <NButton type="submit" size="sm" color="brand" :disabled="busy">
            <NIcon name="upload" /> {{ busy ? "Uploading…" : "Add to the library" }}
          </NButton>
        </div>
      </div>
    </form>

    <div class="mb-4 grid gap-3 rounded-2xl bg-base-0 p-4 shadow-soft sm:grid-cols-2">
      <label class="grid gap-1 text-xs font-bold text-base-600">
        Search descriptions
        <NInput v-model="search" type="search" placeholder="e.g. classroom" />
      </label>
    </div>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading" class="text-sm text-base-550">Loading photos…</p>
    <NEmptyState v-else-if="!items.length" icon="camera" tone="sky" title="No photos yet">
      Add Bellvicks' own photos above. Stock photos aren't added here.
    </NEmptyState>
    <ul
      v-else
      role="list"
      :class="
        cn(
          'grid gap-4 sm:grid-cols-2 xl:grid-cols-3 transition-opacity',
          isFetching && 'opacity-60',
        )
      "
    >
      <li v-for="m in items" :key="m.id" class="rounded-2xl bg-base-0 p-4 shadow-soft">
        <div class="relative">
          <img
            :src="m.url"
            :alt="m.alt"
            class="aspect-[4/3] w-full rounded-xl bg-base-100 object-cover"
            loading="lazy"
          />
          <AdStatusBadge
            class="absolute top-2 left-2"
            :label="mediaShowable(m) ? 'Can be shown' : 'Hidden: no consent yet'"
            :tone="mediaShowable(m) ? 'success' : 'attention'"
          />
        </div>
        <p class="mt-2 text-sm text-base-600">{{ m.alt }}</p>
        <details class="mt-2">
          <summary class="cursor-pointer text-sm font-bold text-forest-500">Edit details</summary>
          <form class="mt-3 grid gap-3" novalidate @submit.prevent="onSave(m.id)">
            <ad-media-details v-model="edits[m.id]!" :errors="editErrors[m.id] ?? {}" />
            <div class="flex flex-wrap gap-2">
              <NButton type="submit" size="sm" color="brand" :disabled="busy">Save</NButton>
              <NButton
                type="button"
                size="sm"
                variant="ghost"
                color="danger"
                :disabled="busy"
                @click="onRemove(m.id)"
              >
                <NIcon name="trash" /> Remove
              </NButton>
            </div>
          </form>
        </details>
      </li>
    </ul>
    <AdPagination
      v-model:page="page"
      v-model:page-size="pageSize"
      :total="total"
      :loading="isFetching"
      label="photos"
    />
  </div>
</template>

<script setup lang="ts">
import { ValidationError } from "yup";
import {
  mediaSchema,
  mediaShowable,
  type AdminMedia,
  type MediaInput,
} from "../../domain/media-form";

const search = ref("");
const debounced = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;
watch(search, (v) => {
  clearTimeout(timer);
  timer = setTimeout(() => (debounced.value = v.trim()), 350);
});
const { page, pageSize } = useAdminPaging(debounced);
const { items, total, servedPage, isLoading, isFetching, error, busy, add, save, remove } =
  useAdminMedia(
    computed(() => ({ page: page.value, pageSize: pageSize.value, q: debounced.value })),
  );
useServedPage(page, servedPage);

const blank = (): MediaInput => ({
  alt: "",
  showsChild: false,
  consent: "not_required",
  credit: "",
});
const fromItem = (m: AdminMedia): MediaInput => ({
  alt: m.alt,
  showsChild: m.showsChild,
  consent: m.consent,
  credit: m.credit,
});

/** Check with the server's own rules (media-form.ts), so mistakes show beside the box. */
async function check(
  input: MediaInput,
): Promise<{ value: MediaInput } | { errors: Record<string, string> }> {
  try {
    return { value: await mediaSchema.validate(input, { abortEarly: false }) };
  } catch (e) {
    if (!(e instanceof ValidationError)) throw e;
    const errors: Record<string, string> = {};
    for (const err of e.inner.length ? e.inner : [e]) errors[err.path || "consent"] ??= err.message;
    return { errors };
  }
}

// Add
const draft = ref<MediaInput>(blank());
const file = ref<File | null>(null);
const preview = ref("");
const addErrors = ref<Record<string, string>>({});
function onPick(e: Event) {
  const input = e.target as HTMLInputElement;
  file.value = input.files?.[0] ?? null;
  input.value = ""; // so choosing the same file again (e.g. after adding it) still registers
  if (preview.value) URL.revokeObjectURL(preview.value);
  preview.value = file.value ? URL.createObjectURL(file.value) : "";
}
onBeforeUnmount(() => preview.value && URL.revokeObjectURL(preview.value));
async function onAdd() {
  const checked = await check(draft.value);
  addErrors.value = "errors" in checked ? checked.errors : {};
  if (!file.value) addErrors.value.photo = "Choose a photo first.";
  if (Object.keys(addErrors.value).length || !("value" in checked) || !file.value) return;
  try {
    await add(file.value, checked.value);
    push.success({ title: "Photo added", message: draft.value.alt });
    draft.value = blank();
    file.value = null;
    preview.value = "";
  } catch (e) {
    push.error({ title: "Couldn't add the photo", message: e instanceof Error ? e.message : "" });
  }
}

// Edit
const edits = reactive<Record<string, MediaInput>>({});
const editErrors = reactive<Record<string, Record<string, string>>>({});
watch(
  items,
  (list) => {
    for (const m of list) edits[m.id] = fromItem(m);
  },
  { immediate: true },
);
async function onSave(id: string) {
  const checked = await check(edits[id]!);
  editErrors[id] = "errors" in checked ? checked.errors : {};
  if (!("value" in checked)) return;
  try {
    await save(id, checked.value);
    push.success({ title: "Saved", message: "" });
  } catch (e) {
    push.error({ title: "Couldn't save", message: e instanceof Error ? e.message : "" });
  }
}
async function onRemove(id: string) {
  if (!window.confirm("Remove this photo from the library? This can't be undone.")) return;
  try {
    await remove(id);
    push.success({ title: "Photo removed", message: "" });
  } catch (e) {
    push.error({ title: "Couldn't remove it", message: e instanceof Error ? e.message : "" });
  }
}
</script>
