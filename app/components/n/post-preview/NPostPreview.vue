<template>
  <dialog
    ref="dialogEl"
    :aria-labelledby="titleId"
    class="n-post-preview m-auto max-h-[92dvh] w-[min(94vw,44rem)] max-w-none overflow-y-auto rounded-[2rem] bg-base-0 p-0 text-base-900 shadow-2xl"
    @click="onDialogClick"
    @close="emit('close')"
  >
    <article v-if="post">
      <!-- The picture only when the post has one: an empty placeholder would fill half the box. -->
      <div :class="post.image.src ? 'relative' : 'relative h-16'">
        <NBlobImage
          v-if="post.image.src"
          :image="post.image"
          mask="none"
          sizes="xs:94vw sm:94vw md:704px"
          class="aspect-[16/9] w-full"
        />
        <button
          type="button"
          aria-label="Close preview"
          class="absolute top-3 right-3 flex size-11 cursor-pointer items-center justify-center rounded-full bg-base-0/90 shadow-soft hover:bg-base-0"
          @click="dialogEl?.close()"
        >
          <NIcon name="close" size="1rem" />
        </button>
      </div>
      <div class="grid gap-4 p-6 sm:p-8">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-base-550">
          <NBadge v-if="post.category" tone="sky">{{ post.category }}</NBadge>
          <time v-if="post.publishedAt" :datetime="toIsoDate(post.publishedAt)">
            {{ formatDisplayDate(post.publishedAt) }}
          </time>
        </div>
        <h2 :id="titleId" class="font-display text-3xl leading-tight font-semibold text-forest-900">
          {{ post.title }}
        </h2>
        <p v-if="post.excerpt" class="text-lg text-base-600">{{ post.excerpt }}</p>
        <div class="mt-2 flex flex-wrap items-center justify-between gap-3">
          <NButton :to="post.href" color="brand" size="lg">
            Read the full story <NIcon name="arrowRight" />
          </NButton>
          <NButton variant="ghost" color="brand" @click="dialogEl?.close()">Close</NButton>
        </div>
      </div>
    </article>
  </dialog>
</template>

<script setup lang="ts">
import { formatDisplayDate, toIsoDate } from "~/utils/date-formatters";
import type { PostPreviewItem } from "./post-preview";

/**
 * A news post or story opened from its card: photo, date, title and summary, with "Read the full
 * story" to its own page. Pass the post to open it, null to close. A native <dialog> +
 * showModal(): focus trap, inert page and Esc for free; focus returns to the card's button.
 * Ids are derived from the post (no useId: lists using this hydrate lazily).
 */
const props = defineProps<{ post: PostPreviewItem | null }>();
const emit = defineEmits<{ close: [] }>();

const dialogEl = ref<HTMLDialogElement | null>(null);
const titleId = computed(() => `post-preview-${props.post?.slug ?? "none"}`);

watch(
  () => props.post,
  (post) => {
    if (post && !dialogEl.value?.open) dialogEl.value?.showModal();
    else if (!post && dialogEl.value?.open) dialogEl.value.close();
  },
);

function onDialogClick(event: MouseEvent) {
  if (event.target === dialogEl.value) dialogEl.value?.close();
}
</script>

<style scoped>
.n-post-preview::backdrop {
  background: rgb(29 26 21 / 0.5);
}
</style>
