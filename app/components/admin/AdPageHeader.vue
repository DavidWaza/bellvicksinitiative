<template>
  <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div class="min-w-0">
      <p v-if="eyebrow" class="text-xs font-bold tracking-widest text-base-550 uppercase">
        {{ eyebrow }}
      </p>
      <h1 class="font-display text-2xl font-semibold text-forest-900 md:text-3xl"><slot /></h1>
      <p v-if="$slots.lead" class="mt-1 text-sm text-base-600"><slot name="lead" /></p>
    </div>
    <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
/** Admin page title row: eyebrow, title, optional lead and actions. */
defineProps<{ eyebrow?: string }>();
</script>
