<template>
  <form
    class="grid gap-3 rounded-2xl bg-base-0 p-5 shadow-soft sm:grid-cols-2"
    novalidate
    @submit.prevent="onSave"
  >
    <div class="flex items-center gap-3 sm:col-span-2">
      <span :class="cn('grid size-12 shrink-0 place-items-center rounded-xl', toneOf.soft)">
        <NIcon :name="iconOf" weight="duotone" size="1.75rem" :class="toneOf.ink" />
      </span>
      <p class="font-display min-w-0 flex-1 truncate text-lg font-semibold text-forest-900">
        {{ form.name || "New item" }}
      </p>
      <label v-if="item" class="flex items-center gap-2 text-sm font-bold">
        <input v-model="form.active" type="checkbox" class="size-5 accent-forest-500" />
        Offered
      </label>
    </div>
    <NField v-slot="f" label="Name" :error="errors.name">
      <NInput :id="f.id" v-model="form.name" maxlength="80" :invalid="f.invalid" />
    </NField>
    <NField v-slot="f" label="Price per child (₦)" :error="errors.priceNgn">
      <NInput
        :id="f.id"
        v-model="form.priceNgn"
        type="number"
        min="100"
        step="1"
        inputmode="numeric"
        :invalid="f.invalid"
      />
    </NField>
    <NField v-slot="f" label="What's included" optional hint="e.g. “2 pairs”.">
      <NInput
        :id="f.id"
        v-model="form.quantityText"
        maxlength="40"
        :aria-describedby="f.describedby"
      />
    </NField>
    <NField
      v-slot="f"
      label="Code"
      :error="errors.slug"
      hint="Used in links and orders. Avoid changing it once set."
    >
      <NInput
        :id="f.id"
        v-model="form.slug"
        maxlength="60"
        class="font-mono"
        :invalid="f.invalid"
        :aria-describedby="f.describedby"
      />
    </NField>
    <NField v-slot="f" label="What it means for the child" optional class="sm:col-span-2">
      <NInput :id="f.id" v-model="form.blurb" maxlength="200" />
    </NField>
    <NField v-slot="f" label="Icon">
      <NSelect :id="f.id" v-model="form.icon" :options="GIFT_ICON_OPTIONS" />
    </NField>
    <NField v-slot="f" label="Colour">
      <NSelect :id="f.id" v-model="form.tone" :options="GIFT_TONE_OPTIONS" />
    </NField>
    <NField v-slot="f" label="Order" hint="Lower numbers show first.">
      <NInput
        :id="f.id"
        v-model="form.sort"
        type="number"
        min="0"
        step="1"
        :aria-describedby="f.describedby"
      />
    </NField>
    <div class="flex items-end">
      <NButton type="submit" size="sm" :disabled="saving">
        <NIcon :name="item ? 'check' : 'plus'" /> {{ item ? "Save" : "Add item" }}
      </NButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ValidationError } from "yup";
import type { IconName } from "~/utils/icons";
import { TONE_CLASSES, type Tone } from "~/utils/tones";
import {
  GIFT_ICON_OPTIONS,
  GIFT_TONE_OPTIONS,
  giftItemSchema,
  type AdminGiftItem,
  type GiftItemInput,
} from "../../domain/gift-item-form";

/** One "Give to a child" item, editable in place. Without `item` it's the "add an item" form. */
const props = defineProps<{ item?: AdminGiftItem; saving: boolean; nextSort?: number }>();
const emit = defineEmits<{
  save: [input: GiftItemInput, id: string | undefined, done: () => void];
}>();

const fromItem = (i?: AdminGiftItem) => ({
  name: i?.name ?? "",
  slug: i?.slug ?? "",
  quantityText: i?.quantityText ?? "",
  priceNgn: i ? String(i.priceNgn) : "",
  blurb: i?.blurb ?? "",
  icon: i?.icon ?? "gift",
  tone: i?.tone ?? "coral",
  active: i?.active ?? true,
  sort: String(i?.sort ?? props.nextSort ?? 0),
});
const form = reactive(fromItem(props.item));
watch(
  () => props.item,
  (i) => Object.assign(form, fromItem(i)),
);
// A new item's code follows its name until typed.
watch(
  () => form.name,
  (n) => {
    if (!props.item)
      form.slug = n
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60);
  },
);

const iconOf = computed(
  () => (GIFT_ICON_OPTIONS.find((o) => o.value === form.icon)?.value ?? "gift") as IconName,
);
const toneOf = computed(
  () =>
    TONE_CLASSES[(GIFT_TONE_OPTIONS.find((o) => o.value === form.tone)?.value ?? "coral") as Tone],
);

const errors = ref<Record<string, string>>({});
async function onSave() {
  errors.value = {};
  try {
    const input = await giftItemSchema.validate(form, { abortEarly: false, stripUnknown: true });
    emit("save", input, props.item?.id, () => {
      if (!props.item) Object.assign(form, fromItem());
    });
  } catch (e) {
    if (!(e instanceof ValidationError)) throw e;
    for (const err of e.inner.length ? e.inner : [e])
      if (err.path && !errors.value[err.path]) errors.value[err.path] = err.message;
  }
}
</script>
