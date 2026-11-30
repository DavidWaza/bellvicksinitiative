<template>
  <gs-detail v-if="product" :key="product.slug" :product="product" />
</template>

<script setup lang="ts">
// Products come from the database (admin → Products). The page renders on first request and is
// then cached (ISR, nuxt.config.ts), so a newly published product needs no deploy.
const route = useRoute();
const shop = useShopCatalogue();
await shop.suspense();
const product = computed(() => shop.product(String(route.params.slug)));
if (!product.value)
  throw createError({ statusCode: 404, statusMessage: "Page not found", fatal: true });

usePageSeo({
  title: `${product.value.name} — The Giving Shop`,
  description: `${product.value.summary} A donated item: the proceeds go to humanitarian work.`,
  image: product.value.image.src,
});
</script>
