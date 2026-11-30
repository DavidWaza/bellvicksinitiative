<template>
  <div>
    <AdPageHeader eyebrow="The Giving Shop">
      Give to a child
      <template #lead>
        School items visitors pay for and Bellvicks gives to children. The “Full school kit” is
        every offered item together. Changes show on the website within about a minute.
      </template>
      <template #actions>
        <NButton to="/shop/give-to-a-child" target="_blank" size="sm" variant="ghost" color="brand">
          View the page <NIcon name="external" />
        </NButton>
      </template>
    </AdPageHeader>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading" class="text-sm text-base-550">Loading…</p>
    <template v-else>
      <p class="mb-4 text-sm text-base-600">
        {{ items.filter((i) => i.active).length }} offered · full kit
        <strong>{{ formatMoney(kitTotal) }}</strong> per child
      </p>
      <ul role="list" class="grid gap-4 xl:grid-cols-2">
        <li v-for="item in items" :key="item.id" :class="!item.active && 'opacity-70'">
          <ad-gift-items-card :item="item" :saving="saving" @save="onSave" />
        </li>
      </ul>
      <h2 class="font-display mt-8 mb-3 text-lg font-semibold text-forest-900">Add an item</h2>
      <ad-gift-items-card :saving="saving" :next-sort="nextSort" @save="onSave" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { formatMoney } from "~/utils/format-money";
import type { GiftItemInput } from "../../domain/gift-item-form";

const { items, isLoading, error, saving, save } = useAdminGiftItems();
const kitTotal = computed(() =>
  items.value.filter((i) => i.active).reduce((n, i) => n + i.priceNgn, 0),
);
const nextSort = computed(() => Math.max(0, ...items.value.map((i) => i.sort)) + 1);

async function onSave(input: GiftItemInput, id: string | undefined, done: () => void) {
  try {
    await save(input, id);
    done();
    push.success({ title: id ? "Saved" : "Item added", message: input.name });
  } catch (e) {
    push.error({
      title: "Couldn't save",
      message: e instanceof Error ? e.message : "Please try again.",
    });
  }
}
</script>
