<template>
  <div class="grid gap-2">
    <p class="text-sm font-bold text-base-900">{{ label }}</p>
    <div class="flex flex-wrap items-start gap-3">
      <div class="relative size-28 shrink-0 overflow-hidden rounded-xl bg-base-100">
        <img v-if="current" :src="current.url" :alt="current.alt" class="size-full object-cover" />
        <span v-else class="grid size-full place-items-center text-base-550"
          ><NIcon name="camera" size="1.5rem"
        /></span>
      </div>
      <div class="grid gap-2">
        <div class="flex flex-wrap gap-2">
          <NButton
            type="button"
            size="sm"
            variant="ghost"
            color="brand"
            :aria-expanded="open"
            @click="open = !open"
          >
            {{ current ? "Change photo" : "Choose a photo" }}
          </NButton>
          <NButton
            v-if="current"
            type="button"
            size="sm"
            variant="ghost"
            color="danger"
            @click="choose(null)"
          >
            Remove photo
          </NButton>
        </div>
        <p
          v-if="current && !showable(current)"
          class="rounded-lg bg-yellow-50 px-2 py-1 text-xs font-bold text-yellow-600"
        >
          This photo shows a child without recorded consent: it won't appear on the website.
        </p>
      </div>
    </div>

    <div v-if="open" class="rounded-2xl border border-base-150 p-3">
      <p v-if="loading" class="text-sm text-base-550">Loading photos…</p>
      <p v-else-if="error" role="alert" class="text-sm text-red-600">{{ error }}</p>
      <p v-else-if="!items.length" class="text-sm text-base-600">
        The library is empty.
        <NuxtLink to="/admin/media" class="font-bold text-forest-500 underline"
          >Add photos</NuxtLink
        >
        first.
      </p>
      <ul v-else role="list" class="grid grid-cols-3 gap-2 sm:grid-cols-5">
        <li v-for="m in items" :key="m.id">
          <button
            type="button"
            :class="
              cn(
                'relative block w-full cursor-pointer overflow-hidden rounded-lg ring-2',
                m.id === current?.id ? 'ring-forest-500' : 'ring-transparent hover:ring-base-150',
              )
            "
            :aria-label="`Choose: ${m.alt}`"
            @click="choose(m)"
          >
            <img :src="m.url" alt="" class="aspect-square w-full object-cover" loading="lazy" />
            <span
              v-if="!showable(m)"
              class="absolute right-1 bottom-1 rounded bg-yellow-50 px-1 text-[10px] font-bold text-yellow-600"
              >No consent</span
            >
          </button>
        </li>
      </ul>
      <div class="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <NuxtLink to="/admin/media" class="font-bold text-forest-500 underline"
          >Add photos to the library</NuxtLink
        >
        <span v-if="pages > 1" class="flex items-center gap-1">
          <NButton
            type="button"
            size="sm"
            variant="ghost"
            color="brand"
            :disabled="page <= 1"
            aria-label="Previous photos"
            @click="page--"
          >
            <NIcon name="caretLeft" />
          </NButton>
          {{ page }} / {{ pages }}
          <NButton
            type="button"
            size="sm"
            variant="ghost"
            color="brand"
            :disabled="page >= pages"
            aria-label="More photos"
            @click="page++"
          >
            <NIcon name="caretRight" />
          </NButton>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { pageCount } from "~/shared/paging";

/**
 * Choose a photo from the library (admin → Photos) for a cause, post, story or team member.
 * v-model is the photo's id; `preview` is the chosen photo as the server sent it. A child's photo
 * without recorded consent can be chosen but is flagged: the website won't show it.
 */
interface PickedMedia {
  id: string;
  url: string;
  alt: string;
  showsChild: boolean;
  consent: "granted" | "pending" | "not_required";
}

const props = withDefaults(defineProps<{ preview?: PickedMedia | null; label?: string }>(), {
  preview: null,
  label: "Photo",
});
const model = defineModel<string | null>({ default: null });
/** The chosen photo itself (url, consent…), for previews. Null when removed. */
const emit = defineEmits<{ change: [media: PickedMedia | null] }>();
const picked = ref<PickedMedia | null | undefined>(undefined);
const current = computed(() => (picked.value === undefined ? props.preview : picked.value));
watch(
  () => props.preview?.id,
  () => (picked.value = undefined),
);

const showable = (m: PickedMedia) => !m.showsChild || m.consent === "granted";
const open = ref(false);
const page = ref(1);
const items = ref<PickedMedia[]>([]);
const total = ref(0);
const loading = ref(false);
const error = ref("");
const pages = computed(() => pageCount(total.value, 25));

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const res = await adminFetch<{ items: PickedMedia[]; total: number }>("/api/admin/media", {
      query: { page: page.value, pageSize: 25 },
    });
    items.value = res.items;
    total.value = res.total;
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Couldn't load the photos.";
  } finally {
    loading.value = false;
  }
}
watch([open, page], ([isOpen]) => isOpen && load());

function choose(m: PickedMedia | null) {
  picked.value = m;
  model.value = m?.id ?? null;
  open.value = false;
  emit("change", m);
}
</script>
