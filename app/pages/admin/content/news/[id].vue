<template>
  <ad-content-post :id="String(route.params.id)" :key="String(route.params.id)" />
</template>

<script setup lang="ts">
definePageMeta({ layout: "admin" });
useHead({ title: "Post — Bellvicks admin" });
const route = useRoute();
</script>
