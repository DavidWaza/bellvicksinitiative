<template>
  <nw-post v-if="post" :key="post.slug" :post="post" />
</template>

<script setup lang="ts">
// Articles come from the admin (News). The page renders on first request and is then cached
// (ISR, nuxt.config.ts), so a newly published article needs no deploy.
const route = useRoute();
const app = usePost(() => String(route.params.slug));
await app.suspense();
const post = computed(() => app.post.value);
if (!post.value)
  throw createError({ statusCode: 404, statusMessage: "Page not found", fatal: true });

usePageSeo({
  title: `${post.value.title} — Bellvicks Initiative`,
  description: post.value.excerpt || post.value.body[0]?.slice(0, 160) || post.value.title,
  image: post.value.image.src,
});
</script>
