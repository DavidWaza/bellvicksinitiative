<template>
  <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-base-600">
    <span
      class="rounded-full bg-forest-50 px-2 py-0.5 font-bold tracking-wide text-forest-500 uppercase"
      >{{ page }}</span
    >
    <span>Shows in {{ place }}.</span>
    <NuxtLink
      :to="to"
      target="_blank"
      class="inline-flex items-center gap-1 font-bold text-forest-500 underline"
      >See it on the website <NIcon name="external" size="0.9em"
    /></NuxtLink>
  </p>
</template>

<script setup lang="ts">
/** "Where this appears": the page, the spot on it, and a link straight to that spot. */
defineProps<{ page: string; place: string; to: string }>();
</script>
