<template>
  <form
    class="grid gap-3 rounded-2xl bg-base-0 p-4 shadow-soft"
    novalidate
    @submit.prevent="onSave"
  >
    <NField v-slot="f" label="Quote" :error="errors.quote">
      <NTextarea :id="f.id" v-model="form.quote" :rows="3" maxlength="600" />
    </NField>
    <div class="grid gap-3 sm:grid-cols-2">
      <NField
        v-slot="f"
        label="Who said it"
        :error="errors.name"
        hint="e.g. “Chiamaka O.”: ask their permission first."
      >
        <NInput
          :id="f.id"
          v-model="form.name"
          maxlength="80"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
        />
      </NField>
      <NField v-slot="f" label="Who they are" optional hint="e.g. “Volunteer, Abuja”.">
        <NInput :id="f.id" v-model="form.role" maxlength="80" :aria-describedby="f.describedby" />
      </NField>
      <NField v-slot="f" label="Shown">
        <NSelect :id="f.id" v-model="form.status" :options="VISIBILITY_OPTIONS" />
      </NField>
      <NField
        v-slot="f"
        label="Order"
        hint="Lower numbers first. The homepage shows the first three."
      >
        <NInput
          :id="f.id"
          v-model="form.sort"
          type="number"
          min="0"
          step="1"
          :aria-describedby="f.describedby"
        />
      </NField>
    </div>
    <div class="flex flex-wrap gap-2">
      <NButton type="submit" size="sm" color="brand" :disabled="saving">
        <NIcon :name="item ? 'check' : 'plus'" /> {{ item ? "Save" : "Add testimonial" }}
      </NButton>
      <NButton
        v-if="item"
        type="button"
        size="sm"
        variant="ghost"
        color="danger"
        :disabled="saving"
        @click="emit('remove')"
      >
        <NIcon name="trash" /> Remove
      </NButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import {
  testimonialSchema,
  VISIBILITY_OPTIONS,
  type TestimonialInput,
} from "../../domain/content-forms";
import type { AdminTestimonial } from "../../domain/content-types";

/** One testimonial, edited in place. Without `item` it's the "add" form. */
const props = defineProps<{ item?: AdminTestimonial; saving: boolean }>();
const emit = defineEmits<{ save: [input: TestimonialInput, done: () => void]; remove: [] }>();

const toForm = (t?: AdminTestimonial) => ({
  quote: t?.quote ?? "",
  name: t?.name ?? "",
  role: t?.role ?? "",
  status: t?.status ?? "published",
  sort: String(t?.sort ?? 0),
});
const form = reactive(toForm(props.item));
watch(
  () => props.item,
  (t) => Object.assign(form, toForm(t)),
);

const errors = ref<Record<string, string>>({});
async function onSave() {
  const checked = await checkForm(testimonialSchema, form);
  errors.value = "errors" in checked ? checked.errors : {};
  if ("value" in checked)
    emit("save", checked.value, () => !props.item && Object.assign(form, toForm()));
}
</script>
