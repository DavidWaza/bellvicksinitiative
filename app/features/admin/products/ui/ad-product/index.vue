<template>
  <div>
    <NuxtLink
      to="/admin/products"
      class="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-forest-500"
    >
      <NIcon name="arrowLeft" /> All products
    </NuxtLink>

    <!-- New product: details first; photos come after the draft exists -->
    <template v-if="isNew">
      <AdPageHeader eyebrow="The Giving Shop">
        Add a product
        <template #lead>Save it as a draft, then add photos and put it in the shop.</template>
      </AdPageHeader>
      <ad-product-form :busy="busy" @submit="onCreate" />
    </template>

    <p v-else-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">
      {{ error.message }}
    </p>
    <p v-else-if="isLoading || !product" class="text-sm text-base-550">Loading the product…</p>

    <template v-else>
      <AdPageHeader eyebrow="The Giving Shop">
        {{ product.name }}
        <template #lead>
          <span class="font-mono">/shop/{{ product.slug }}</span>
          <template v-if="product.itemOffer">
            · from item offer
            <NuxtLink
              to="/admin/item-offers"
              class="font-mono font-bold text-forest-500 underline"
              >{{ product.itemOffer.reference }}</NuxtLink
            >
          </template>
        </template>
        <template #actions>
          <AdStatusBadge
            :label="PUBLISH_STATUS_LABELS[product.status]"
            :tone="PUBLISH_STATUS_TONES[product.status]"
          />
        </template>
      </AdPageHeader>

      <div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div class="grid gap-6">
          <ad-product-photos
            :product="product"
            :busy="busy"
            :uploading="uploading"
            @add="onAddPhotos"
            @move="(imageId, by) => act(() => movePhoto(imageId, by))"
            @remove="(imageId) => act(() => removePhoto(imageId), 'Photo removed')"
            @save-alts="(alts) => act(() => saveAlts(alts), 'Descriptions saved')"
          />
          <ad-product-form :product="product" :busy="busy" @submit="onSave" />
        </div>

        <!-- In the shop or not -->
        <aside
          class="grid gap-4 rounded-2xl bg-base-0 p-5 shadow-soft xl:sticky xl:top-6"
          aria-labelledby="status-h"
        >
          <h2 id="status-h" class="font-display text-lg font-semibold text-forest-900">
            In the shop
          </h2>
          <p class="text-sm text-base-600">{{ STATUS_HELP[product.status] }}</p>
          <p
            v-if="product.status !== 'published' && readiness"
            class="rounded-xl bg-sun-100 p-3 text-sm"
          >
            {{ readiness }}
          </p>
          <div class="flex flex-wrap gap-2">
            <NButton
              v-if="product.status !== 'published'"
              size="sm"
              color="brand"
              :disabled="busy || Boolean(readiness)"
              @click="onStatus('published')"
            >
              Put in the shop
            </NButton>
            <NButton
              v-if="product.status === 'published'"
              size="sm"
              variant="ghost"
              color="brand"
              :disabled="busy"
              @click="onStatus('draft')"
            >
              Take out of the shop
            </NButton>
            <NButton
              v-if="product.status === 'archived'"
              size="sm"
              variant="ghost"
              color="brand"
              :disabled="busy"
              @click="onStatus('draft')"
            >
              Back to drafts
            </NButton>
            <NButton
              v-if="product.status !== 'archived'"
              size="sm"
              variant="ghost"
              color="brand"
              :disabled="busy"
              @click="onStatus('archived')"
            >
              Archive
            </NButton>
          </div>
          <NButton
            v-if="product.status === 'published'"
            :to="`/shop/${product.slug}`"
            target="_blank"
            size="sm"
            variant="ghost"
            color="brand"
            class="justify-self-start"
          >
            View in the shop <NIcon name="external" />
          </NButton>
          <div class="border-t border-base-100 pt-4 text-sm">
            <p v-if="product.orderCount" class="text-base-600">
              In {{ product.orderCount }} order{{ product.orderCount === 1 ? "" : "s" }}, so it can
              be archived but not deleted.
            </p>
            <NButton
              v-else
              size="sm"
              variant="ghost"
              color="danger"
              :disabled="busy"
              @click="onDelete"
            >
              <NIcon name="trash" /> Delete this product
            </NButton>
          </div>
        </aside>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import {
  PUBLISH_STATUS_LABELS,
  PUBLISH_STATUS_TONES,
  publishProblem,
  type ProductInput,
  type PublishStatus,
} from "../../domain/product-form";

const props = defineProps<{ id: string }>();
const isNew = computed(() => props.id === "new");
const {
  product,
  isLoading,
  error,
  busy,
  create,
  save,
  setStatus,
  remove,
  addPhotos,
  movePhoto,
  saveAlts,
  removePhoto,
} = useAdminProduct(() => (isNew.value ? "" : props.id));

const STATUS_HELP: Record<PublishStatus, string> = {
  draft: "A draft: only staff can see it.",
  published: "On the website now. Changes appear within about a minute.",
  archived: "Archived: hidden from the shop and kept for the records.",
};
const readiness = computed(() =>
  product.value
    ? publishProblem({
        priceNgn: product.value.priceNgn,
        photos: product.value.images.length,
        variants: product.value.variants.length,
      })
    : "",
);

const fail = (title: string, e: unknown) =>
  push.error({ title, message: e instanceof Error ? e.message : "Please try again." });

/** Runs a change and reports it. */
async function act(fn: () => Promise<unknown>, success?: string) {
  try {
    await fn();
    if (success) push.success({ title: success, message: "" });
  } catch (e) {
    fail("Couldn't save that", e);
  }
}

async function onCreate(input: ProductInput) {
  try {
    const { id, warning } = await create(input);
    push.success({
      title: "Draft created",
      message: warning || "Now add photos, then put it in the shop.",
    });
    await navigateTo(`/admin/products/${id}`, { replace: true });
  } catch (e) {
    fail("Couldn't create the product", e);
  }
}
const onSave = (input: ProductInput) => act(() => save(input), "Saved");

const uploading = ref(false);
async function onAddPhotos(files: File[]) {
  uploading.value = true;
  try {
    const { failed, skipped } = await addPhotos(files, product.value?.name ?? "");
    if (failed.length)
      push.error({ title: "Some photos didn't upload", message: failed.join(" ") });
    else if (skipped)
      push.warning({
        title: "Photos added",
        message: `${skipped} skipped: a product can have up to 8.`,
      });
    else push.success({ title: files.length === 1 ? "Photo added" : "Photos added", message: "" });
  } finally {
    uploading.value = false;
  }
}

async function onStatus(status: PublishStatus) {
  await act(
    () => setStatus(status),
    status === "published"
      ? "It's in the shop"
      : status === "archived"
        ? "Archived"
        : "Moved to drafts",
  );
}
async function onDelete() {
  if (!window.confirm("Delete this product and its photos? This can't be undone.")) return;
  try {
    await remove();
    push.success({ title: "Product deleted", message: "" });
    await navigateTo("/admin/products", { replace: true });
  } catch (e) {
    fail("Couldn't delete it", e);
  }
}
</script>
