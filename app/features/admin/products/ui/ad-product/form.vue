<template>
  <form class="grid gap-6" novalidate @submit.prevent="onSubmit">
    <!-- Details -->
    <section
      class="grid gap-4 rounded-2xl bg-base-0 p-5 shadow-soft sm:grid-cols-2"
      aria-labelledby="details-h"
    >
      <h2 id="details-h" class="font-display text-lg font-semibold text-forest-900 sm:col-span-2">
        Details
      </h2>
      <NField v-slot="f" label="Name" :error="errors.name" class="sm:col-span-2">
        <NInput
          :id="f.id"
          v-model="form.name"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          maxlength="120"
        />
      </NField>
      <NField
        v-slot="f"
        label="Web address"
        :error="errors.slug"
        :hint="`bellvicksinitiative.org/shop/${form.slug || '…'}`"
        class="sm:col-span-2"
      >
        <NInput
          :id="f.id"
          v-model="form.slug"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          maxlength="80"
          class="font-mono"
          @input="slugTouched = true"
        />
      </NField>
      <NField v-slot="f" label="Category" :error="errors.category">
        <NSelect :id="f.id" v-model="form.category" :options="CATEGORY_OPTIONS" />
      </NField>
      <NField v-slot="f" label="Price (₦)" :error="errors.priceNgn">
        <NInput
          :id="f.id"
          v-model="form.priceNgn"
          type="number"
          min="0"
          step="1"
          inputmode="numeric"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
        />
      </NField>
      <NField
        v-slot="f"
        label="One-line summary"
        :error="errors.summary"
        optional
        hint="Shown on the product card."
        class="sm:col-span-2"
      >
        <NInput
          :id="f.id"
          v-model="form.summary"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          maxlength="200"
        />
      </NField>
      <NField
        v-slot="f"
        label="Description"
        :error="errors.description"
        optional
        hint="Leave a blank line between paragraphs."
        class="sm:col-span-2"
      >
        <NTextarea
          :id="f.id"
          v-model="form.description"
          :rows="5"
          :aria-describedby="f.describedby"
          maxlength="5000"
        />
      </NField>
      <NField
        v-slot="f"
        label="Quick facts"
        :error="errors.details"
        optional
        hint="One per line, e.g. “100% cotton”."
        class="sm:col-span-2"
      >
        <NTextarea :id="f.id" v-model="form.details" :rows="3" :aria-describedby="f.describedby" />
      </NField>
      <NField v-slot="f" label="Badge" optional>
        <NSelect :id="f.id" v-model="form.badge" :options="BADGE_OPTIONS" />
      </NField>
      <NField
        v-slot="f"
        label="Shop order"
        :error="errors.sort"
        hint="Lower numbers show first (the first three are featured)."
      >
        <NInput
          :id="f.id"
          v-model="form.sort"
          type="number"
          step="1"
          :aria-describedby="f.describedby"
        />
      </NField>
    </section>

    <!-- Donor -->
    <section class="grid gap-4 rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="donor-h">
      <h2 id="donor-h" class="font-display text-lg font-semibold text-forest-900">
        Who donated it
      </h2>
      <NField v-slot="f" label="Donor's name" optional hint="For the team's records.">
        <NInput
          :id="f.id"
          v-model="form.donorName"
          :aria-describedby="f.describedby"
          maxlength="120"
        />
      </NField>
      <label class="flex items-start gap-3 text-sm">
        <input
          v-model="form.showDonor"
          type="checkbox"
          class="mt-0.5 size-5 accent-forest-500"
          :disabled="!form.donorName.trim()"
        />
        <span>
          <strong>Thank them by name on the product page.</strong>
          Only tick this if the donor has agreed to be named.
        </span>
      </label>
    </section>

    <!-- Options and stock -->
    <section class="rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="options-h">
      <h2 id="options-h" class="font-display text-lg font-semibold text-forest-900">
        Options and stock
      </h2>
      <p class="mt-1 text-sm text-base-600">
        One row per colour and size. No choice to make? Keep one row with colour and size blank.
        Leave stock blank for no limit. “In checkouts” are held by people paying right now.
      </p>
      <p v-if="errors.variants" role="alert" class="mt-2 text-sm font-medium text-red-600">
        {{ errors.variants }}
      </p>
      <div class="mt-3 overflow-x-auto">
        <table class="w-full min-w-160 text-left text-sm">
          <thead class="text-xs tracking-wider text-base-550 uppercase">
            <tr>
              <th class="py-2 pr-2">Colour</th>
              <th class="px-2 py-2">Swatch</th>
              <th class="px-2 py-2">Size</th>
              <th class="px-2 py-2">Stock</th>
              <th class="px-2 py-2">In checkouts</th>
              <th class="py-2 pl-2"><span class="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(v, i) in form.variants" :key="v.key" class="align-top">
              <td class="py-1.5 pr-2">
                <NInput
                  v-model="v.colour"
                  :aria-label="`Option ${i + 1} colour`"
                  placeholder="e.g. White"
                  maxlength="40"
                />
              </td>
              <td class="px-2 py-1.5">
                <input
                  v-model="v.colourHex"
                  type="color"
                  :aria-label="`Option ${i + 1} swatch colour`"
                  :disabled="!v.colour.trim()"
                  class="h-12 w-14 cursor-pointer rounded-lg border border-base-150 bg-base-0 p-1 disabled:opacity-40"
                />
              </td>
              <td class="px-2 py-1.5">
                <NInput
                  v-model="v.size"
                  :aria-label="`Option ${i + 1} size`"
                  placeholder="e.g. M"
                  maxlength="20"
                  class="w-24"
                />
              </td>
              <td class="px-2 py-1.5">
                <NInput
                  v-model="v.stock"
                  type="number"
                  min="0"
                  step="1"
                  inputmode="numeric"
                  placeholder="No limit"
                  :aria-label="`Option ${i + 1} stock`"
                  :invalid="Boolean(errors[`variants[${i}].stock`])"
                  class="w-28"
                />
                <p v-if="errors[`variants[${i}].stock`]" class="mt-1 text-xs text-red-600">
                  {{ errors[`variants[${i}].stock`] }}
                </p>
              </td>
              <td class="px-2 py-3 text-base-600">{{ v.reserved || "—" }}</td>
              <td class="py-1.5 pl-2">
                <NButton
                  type="button"
                  size="sm"
                  variant="ghost"
                  color="danger"
                  :aria-label="`Remove option ${i + 1}`"
                  :disabled="form.variants.length <= 1 || v.reserved > 0"
                  @click="form.variants.splice(i, 1)"
                >
                  <NIcon name="trash" />
                </NButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <NButton
        type="button"
        size="sm"
        variant="ghost"
        color="brand"
        class="mt-2"
        :disabled="form.variants.length >= MAX_VARIANTS"
        @click="addVariant"
      >
        <NIcon name="plus" /> Add an option
      </NButton>
    </section>

    <div class="flex flex-wrap items-center gap-3">
      <NButton type="submit" :disabled="busy">
        <NIcon name="check" /> {{ isNew ? "Create draft" : "Save changes" }}
      </NButton>
      <p v-if="Object.keys(errors).length" role="alert" class="text-sm font-medium text-red-600">
        Please fix the highlighted fields.
      </p>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ValidationError } from "yup";
import {
  BADGES,
  CATEGORY_LABELS,
  MAX_VARIANTS,
  productSchema,
  slugify,
  type ProductInput,
} from "../../domain/product-form";
import type { AdminProduct } from "../../domain/product-types";

/**
 * The product's details and options. Values are kept as typed text and checked with the same
 * schema the server uses (product-form.ts), which also turns numbers and blank stock into values.
 */
const props = defineProps<{ product?: AdminProduct | null; busy: boolean }>();
const emit = defineEmits<{ submit: [input: ProductInput] }>();
const isNew = computed(() => !props.product);

const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({
  value,
  label,
}));
const BADGE_OPTIONS = [
  { value: "", label: "None" },
  ...BADGES.map((b) => ({ value: b, label: b })),
];

let nextKey = 0;
interface VariantRow {
  key: number;
  id?: string;
  colour: string;
  colourHex: string;
  size: string;
  stock: string;
  reserved: number;
}
const blankVariant = (): VariantRow => ({
  key: nextKey++,
  colour: "",
  colourHex: "#d9d4c7",
  size: "",
  stock: "",
  reserved: 0,
});

function fromProduct(p: AdminProduct | null | undefined) {
  return {
    name: p?.name ?? "",
    slug: p?.slug ?? "",
    category: p?.category ?? "clothing",
    priceNgn: p ? String(p.priceNgn) : "",
    summary: p?.summary ?? "",
    description: p?.description ?? "",
    details: p?.details ?? "",
    badge: p?.badge ?? "",
    donorName: p?.donorName ?? "",
    showDonor: p?.showDonor ?? false,
    sort: String(p?.sort ?? 0),
    variants: p?.variants.length
      ? p.variants.map((v) => ({
          key: nextKey++,
          id: v.id,
          colour: v.colour,
          colourHex: v.colourHex || "#d9d4c7",
          size: v.size,
          stock: v.stock === null ? "" : String(v.stock),
          reserved: v.reserved,
        }))
      : [blankVariant()],
  };
}
const form = reactive(fromProduct(props.product));
// After a save the server sends the product back: show what was stored (new option ids etc.).
watch(
  () => props.product?.updatedAt,
  () => Object.assign(form, fromProduct(props.product)),
);

const slugTouched = ref(!isNew.value);
watch(
  () => form.name,
  (name) => {
    if (!slugTouched.value) form.slug = slugify(name);
  },
);
watch(
  () => form.donorName,
  (n) => {
    if (!n.trim()) form.showDonor = false;
  },
);
const addVariant = () => form.variants.push(blankVariant());

const errors = ref<Record<string, string>>({});
async function onSubmit() {
  errors.value = {};
  try {
    const input = await productSchema.validate(
      {
        ...form,
        variants: form.variants.map((v) => ({
          id: v.id,
          colour: v.colour,
          colourHex: v.colour.trim() ? v.colourHex : "",
          size: v.size,
          stock: v.stock,
        })),
      },
      { abortEarly: false, stripUnknown: true },
    );
    emit("submit", input);
  } catch (e) {
    if (!(e instanceof ValidationError)) throw e;
    for (const err of e.inner.length ? e.inner : [e])
      if (err.path && !errors.value[err.path]) errors.value[err.path] = err.message;
  }
}
</script>
