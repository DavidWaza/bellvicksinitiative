<template>
  <div class="flex min-h-dvh items-center justify-center bg-base-50 px-4 py-12">
    <div class="w-full max-w-md rounded-3xl bg-base-0 p-6 shadow-soft sm:p-8">
      <h1 class="font-display text-2xl font-semibold text-forest-900">Choose your password</h1>

      <p
        v-if="linkError"
        role="alert"
        class="mt-4 rounded-2xl bg-coral-50 p-4 text-sm text-base-900"
      >
        {{ linkError }}
        <NuxtLink to="/admin/login" class="font-bold text-forest-500 underline"
          >Request a new link</NuxtLink
        >
      </p>

      <div v-else-if="done" role="status" class="mt-4 grid gap-4">
        <p class="rounded-2xl bg-mint-100 p-4 text-sm text-base-900">
          Your password is set. Sign in with it now.
        </p>
        <NButton to="/admin/login" color="brand" class="w-full">Go to sign in</NButton>
      </div>

      <form v-else class="mt-5 grid gap-5" novalidate @submit.prevent="onSave">
        <p class="text-sm text-base-600">
          At least {{ MIN_PASSWORD }} characters. A short sentence you'll remember works well.
        </p>
        <NField v-slot="f" label="New password">
          <NInput
            :id="f.id"
            v-model="password"
            type="password"
            autocomplete="new-password"
            :aria-describedby="f.describedby"
          />
        </NField>
        <NField v-slot="f" label="Type it again">
          <NInput
            :id="f.id"
            v-model="confirm"
            type="password"
            autocomplete="new-password"
            :aria-describedby="f.describedby"
          />
        </NField>
        <p v-if="error" role="alert" class="text-sm font-medium text-red-600">{{ error }}</p>
        <NButton type="submit" size="lg" color="brand" :disabled="busy" class="w-full"
          >Save password</NButton
        >
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { MIN_PASSWORD } from "../../domain/session-types";

/**
 * Opened from the email link (password reset or staff invitation). The link carries one-time
 * tokens in the address's #fragment; they're read once, removed from the address bar, and sent
 * only to our server, which uses them to set this person's password.
 */
const { setPassword, busy } = useAdminSession();
const tokens = ref<{ accessToken: string; refreshToken: string } | null>(null);
const linkError = ref("");
const password = ref("");
const confirm = ref("");
const error = ref("");
const done = ref(false);

onMounted(() => {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  history.replaceState(null, "", window.location.pathname); // don't leave tokens in the address bar
  if (hash.get("error")) linkError.value = "This link has expired or was already used.";
  else if (hash.get("access_token") && hash.get("refresh_token"))
    tokens.value = {
      accessToken: hash.get("access_token")!,
      refreshToken: hash.get("refresh_token")!,
    };
  else linkError.value = "This page only works from the link in your email.";
});

async function onSave() {
  error.value = "";
  if (password.value.length < MIN_PASSWORD)
    return void (error.value = `Use at least ${MIN_PASSWORD} characters.`);
  if (password.value !== confirm.value)
    return void (error.value = "The two passwords don't match.");
  try {
    await setPassword(tokens.value!.accessToken, tokens.value!.refreshToken, password.value);
    password.value = confirm.value = "";
    done.value = true;
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Couldn't save the password.";
  }
}
</script>
