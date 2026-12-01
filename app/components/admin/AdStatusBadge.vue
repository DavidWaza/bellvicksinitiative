<template>
  <span
    :class="
      cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap',
        palette.bg,
        palette.fg,
        palette.bd,
      )
    "
  >
    <span :class="cn('size-1.5 shrink-0 rounded-full', palette.dot)" aria-hidden="true" />
    {{ label }}
  </span>
</template>

<script setup lang="ts">
import { STATUS_TONE_PALETTE, type StatusTone } from "~/utils/status";

/**
 * A status pill in the admin, in the site's semantic colours (utils/status): amber = waiting on
 * someone, blue = in progress, green = done, red = a problem or refused, grey = closed. The text
 * always carries the meaning; colour only helps scanning.
 */
const props = defineProps<{ label: string; tone: StatusTone }>();
const palette = computed(() => STATUS_TONE_PALETTE[props.tone]);
</script>
