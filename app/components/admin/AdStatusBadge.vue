<template>
  <span
    :class="
      cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap',
        TONE_CLASSES[tone].soft,
        TONE_CLASSES[tone].text,
      )
    "
  >
    {{ label }}
  </span>
</template>

<script setup lang="ts">
import { TONE_CLASSES, type Tone } from "~/utils/tones";

/** A status pill in the admin (order, donation, form). Text carries the meaning, not colour. */
defineProps<{ label: string; tone: Tone }>();
</script>
