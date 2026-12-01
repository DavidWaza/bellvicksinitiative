<template>
  <div class="min-h-dvh bg-base-50 text-base-900">
    <!-- The photo shapes (blob, circle…) used by previews of the website's sections. -->
    <NMaskDefs />
    <!-- Top bar -->
    <header class="sticky top-0 z-30 border-b border-base-150 bg-base-0/95 backdrop-blur">
      <div class="flex h-16 items-center gap-3 px-4 lg:px-6">
        <button
          type="button"
          class="grid size-11 place-items-center rounded-xl hover:bg-base-100 lg:hidden"
          :aria-expanded="menuOpen"
          aria-controls="admin-nav"
          aria-label="Menu"
          @click="menuOpen = !menuOpen"
        >
          <NIcon :name="menuOpen ? 'close' : 'menu'" size="1.4rem" />
        </button>
        <NuxtLink to="/admin" class="flex items-center gap-2">
          <img src="/brand/logo-160.png" alt="" width="32" height="32" class="size-8" />
          <span class="font-display text-lg font-semibold text-forest-900">Bellvicks admin</span>
        </NuxtLink>
        <div class="ml-auto flex items-center gap-3">
          <div v-if="me" class="hidden text-right sm:block">
            <p class="text-sm font-bold text-base-900">{{ me.name || me.email }}</p>
            <p class="text-xs text-base-550">{{ ROLE_LABELS[me.role] }}</p>
          </div>
          <NButton size="sm" variant="ghost" color="brand" @click="onSignOut">Sign out</NButton>
        </div>
      </div>
    </header>

    <div class="lg:grid lg:grid-cols-[15rem_1fr]">
      <aside
        id="admin-nav"
        :class="
          cn(
            'border-b border-base-150 bg-base-0 p-3 lg:sticky lg:top-16 lg:block lg:h-[calc(100dvh-4rem)] lg:border-r lg:border-b-0',
            menuOpen ? 'block' : 'hidden',
          )
        "
      >
        <ad-shell-nav v-if="me" :role="me.role" @navigate="menuOpen = false" />
        <NuxtLink
          to="/"
          class="mt-4 flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm text-base-600 hover:bg-base-100"
        >
          <NIcon name="arrowLeft" /> Back to the website
        </NuxtLink>
      </aside>
      <main id="main" class="min-w-0 p-4 lg:p-8">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ROLE_LABELS } from "~/utils/admin-routing";

/** The admin's frame: top bar, role-aware sidebar (a toggle on phones), content. */
const { me, signOut } = useAdminSession();
const menuOpen = ref(false);
useHead({ meta: [{ name: "robots", content: "noindex, nofollow" }], title: "Bellvicks admin" });

async function onSignOut() {
  await signOut();
  await navigateTo("/admin/login");
}
</script>
