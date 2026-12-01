<template>
  <!-- A photo's description, child/consent answer and credit (used to add and to edit). -->
  <div class="grid gap-3">
    <NField
      v-slot="f"
      label="What the photo shows"
      :error="errors.alt"
      hint="Read aloud to blind visitors, e.g. “Children reading in a classroom in Keffi”."
    >
      <NInput
        :id="f.id"
        v-model="model.alt"
        maxlength="300"
        :invalid="f.invalid"
        :aria-describedby="f.describedby"
      />
    </NField>
    <label class="flex items-start gap-3 text-sm">
      <input v-model="model.showsChild" type="checkbox" class="mt-0.5 size-5 accent-forest-500" />
      <span
        ><strong>A child can be seen in this photo.</strong> Their guardian's consent is needed
        before it can be shown.</span
      >
    </label>
    <NField v-slot="f" label="Consent" :error="errors.consent">
      <NSelect :id="f.id" v-model="model.consent" :options="consentOptions" />
    </NField>
    <NField v-slot="f" label="Credit" optional hint="Who took it, if they should be named.">
      <NInput :id="f.id" v-model="model.credit" maxlength="200" :aria-describedby="f.describedby" />
    </NField>
  </div>
</template>

<script setup lang="ts">
import { CONSENT_OPTIONS, type Consent } from "../../domain/media-form";

const model = defineModel<{ alt: string; showsChild: boolean; consent: Consent; credit: string }>({
  required: true,
});
defineProps<{ errors: Record<string, string> }>();

// "Not needed" only makes sense when no child is in the photo.
const consentOptions = computed(() =>
  model.value.showsChild
    ? CONSENT_OPTIONS.filter((o) => o.value !== "not_required")
    : CONSENT_OPTIONS,
);
watch(
  () => model.value.showsChild,
  (child) => {
    if (child && model.value.consent === "not_required") model.value.consent = "pending";
    if (!child && model.value.consent === "pending") model.value.consent = "not_required";
  },
);
</script>
