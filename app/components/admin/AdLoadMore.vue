<template>
  <div class="mt-4 flex justify-center">
    <NButton
      v-if="hasMore"
      variant="ghost"
      color="brand"
      :disabled="loading"
      @click="$emit('more')"
    >
      <NIcon v-if="loading" name="spinner" class="animate-spin" /> Load more
    </NButton>
    <p v-else-if="count" class="text-xs text-base-550">That's everything ({{ count }}).</p>
  </div>
</template>

<script setup lang="ts">
/** "Load more" for keyset-paged admin lists. */
defineProps<{ hasMore: boolean; loading: boolean; count: number }>();
defineEmits<{ more: [] }>();
</script>
