<template>
  <component
    :is="to ? NuxtLink : 'div'"
    :to="to"
    :class="
      cn(
        'flex h-full items-start gap-4 rounded-2xl bg-base-0 p-5 shadow-soft',
        to && 'transition-shadow hover:ring-2 hover:ring-forest-500',
      )
    "
  >
    <NIconBlob :icon="icon" :tone="tone" class="size-12 shrink-0" />
    <div class="min-w-0">
      <p class="text-sm font-bold text-base-600">{{ label }}</p>
      <p class="font-display text-3xl font-semibold text-forest-900">{{ value ?? "—" }}</p>
      <p class="text-xs text-base-550"><slot /></p>
    </div>
  </component>
</template>

<script setup lang="ts">
import { NuxtLink } from "#components";
import type { IconName } from "~/utils/icons";
import type { Tone } from "~/utils/tones";

/** One number on the overview, optionally linking to the list behind it. */
defineProps<{ icon: IconName; tone: Tone; label: string; value: number | null; to?: string }>();
</script>
