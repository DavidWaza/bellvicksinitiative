<template>
  <section class="rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="photos-h">
    <h2 id="photos-h" class="font-display text-lg font-semibold text-forest-900">Photos</h2>
    <p class="mt-1 text-sm text-base-600">
      Up to {{ MAX_PRODUCT_PHOTOS }}. The first is the main photo. Clear, bright, plain backgrounds
      work best. Photos are made smaller before upload.
    </p>

    <ul
      v-if="product.images.length"
      role="list"
      class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <li v-for="(img, i) in product.images" :key="img.id" class="rounded-2xl bg-base-50 p-3">
        <div class="relative">
          <img
            :src="img.url"
            :alt="alts[img.id] || img.alt"
            class="aspect-square w-full rounded-xl bg-base-100 object-cover"
            loading="lazy"
          />
          <span
            v-if="i === 0"
            class="absolute top-2 left-2 rounded-full bg-base-0/95 px-2 py-0.5 text-xs font-bold text-forest-900"
          >
            Main photo
          </span>
        </div>
        <label class="mt-2 grid gap-1 text-xs font-bold text-base-600">
          What it shows
          <NInput
            v-model="alts[img.id]"
            maxlength="200"
            placeholder="e.g. A white T-shirt, folded"
          />
        </label>
        <div class="mt-2 flex items-center gap-1">
          <NButton
            size="sm"
            variant="ghost"
            color="brand"
            :aria-label="`Move photo ${i + 1} earlier`"
            :disabled="busy || i === 0"
            @click="emit('move', img.id, -1)"
          >
            <NIcon name="caretLeft" />
          </NButton>
          <NButton
            size="sm"
            variant="ghost"
            color="brand"
            :aria-label="`Move photo ${i + 1} later`"
            :disabled="busy || i === product.images.length - 1"
            @click="emit('move', img.id, 1)"
          >
            <NIcon name="caretRight" />
          </NButton>
          <NButton
            size="sm"
            variant="ghost"
            color="danger"
            class="ml-auto"
            :aria-label="`Remove photo ${i + 1}`"
            :disabled="busy"
            @click="onRemove(img.id)"
          >
            <NIcon name="trash" />
          </NButton>
        </div>
      </li>
    </ul>

    <div class="mt-4 flex flex-wrap items-center gap-3">
      <label
        :class="
          cn(
            'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-forest-500 px-5 text-sm font-bold text-base-0 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest-500',
            (busy || full) && 'pointer-events-none opacity-50',
          )
        "
      >
        <NIcon name="upload" /> {{ uploading ? "Uploading…" : "Add photos" }}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          class="sr-only"
          :disabled="busy || full"
          @change="onPick"
        />
      </label>
      <NButton
        v-if="product.images.length"
        size="sm"
        variant="ghost"
        color="brand"
        :disabled="busy || !altsChanged"
        @click="emit('saveAlts', { ...alts })"
      >
        Save descriptions
      </NButton>
      <p v-if="full" class="text-sm text-base-550">That's the most photos a product can have.</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { MAX_PRODUCT_PHOTOS } from "../../domain/product-form";
import type { AdminProduct } from "../../domain/product-types";

const props = defineProps<{ product: AdminProduct; busy: boolean; uploading: boolean }>();
const emit = defineEmits<{
  add: [files: File[]];
  move: [imageId: string, by: -1 | 1];
  remove: [imageId: string];
  saveAlts: [alts: Record<string, string>];
}>();

const full = computed(() => props.product.images.length >= MAX_PRODUCT_PHOTOS);
const alts = reactive<Record<string, string>>({});
watch(
  () => props.product.images,
  (images) => {
    for (const i of images) if (alts[i.id] === undefined) alts[i.id] = i.alt;
  },
  { immediate: true },
);
const altsChanged = computed(() => props.product.images.some((i) => (alts[i.id] ?? "") !== i.alt));

function onPick(e: Event) {
  const input = e.target as HTMLInputElement;
  const files = [...(input.files ?? [])];
  input.value = "";
  if (files.length) emit("add", files);
}
function onRemove(imageId: string) {
  if (window.confirm("Remove this photo? This can't be undone.")) emit("remove", imageId);
}
</script>
