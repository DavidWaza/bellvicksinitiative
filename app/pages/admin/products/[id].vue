<template>
  <ad-product :id="String(route.params.id)" :key="String(route.params.id)" />
</template>

<script setup lang="ts">
definePageMeta({ layout: "admin" });
useHead({ title: "Product — Bellvicks admin" });
const route = useRoute();
</script>
