<template>
  <nav aria-label="Admin" class="flex flex-col gap-1">
    <NuxtLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      :class="
        cn(
          'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold transition-colors',
          isActive(item.to)
            ? 'bg-forest-500 text-base-0'
            : 'text-base-700 hover:bg-base-100 hover:text-forest-900',
        )
      "
      :aria-current="isActive(item.to) ? 'page' : undefined"
      @click="$emit('navigate')"
    >
      <NIcon :name="item.icon" weight="duotone" size="1.25rem" />
      {{ item.label }}
    </NuxtLink>
  </nav>
</template>

<script setup lang="ts">
import { ADMIN_NAV, type StaffRole } from "~/utils/admin-routing";

/** The admin's sections, filtered to what this role may open (ADMIN_NAV is the single map). */
const props = defineProps<{ role: StaffRole }>();
defineEmits<{ navigate: [] }>();
const route = useRoute();
const items = computed(() => ADMIN_NAV.filter((n) => n.roles.includes(props.role)));
const isActive = (to: string) =>
  to === "/admin" ? route.path === "/admin" : route.path === to || route.path.startsWith(`${to}/`);
</script>
