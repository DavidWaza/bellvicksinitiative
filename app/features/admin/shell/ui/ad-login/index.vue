<template>
  <div class="flex min-h-dvh items-center justify-center bg-base-50 px-4 py-12">
    <div class="w-full max-w-md">
      <div class="mb-6 flex items-center justify-center gap-3">
        <img src="/brand/logo-160.png" alt="" width="44" height="44" class="size-11" />
        <p class="font-display text-2xl font-semibold text-forest-900">Bellvicks admin</p>
      </div>

      <div class="rounded-3xl bg-base-0 p-6 shadow-soft sm:p-8">
        <!-- 1. Email + password -->
        <form v-if="step === 'password'" class="grid gap-5" novalidate @submit.prevent="onPassword">
          <h1 class="font-display text-2xl font-semibold text-forest-900">Sign in</h1>
          <NField v-slot="f" label="Email">
            <NInput
              :id="f.id"
              v-model="email"
              type="email"
              autocomplete="username"
              required
              :aria-describedby="f.describedby"
            />
          </NField>
          <NField v-slot="f" label="Password">
            <NInput
              :id="f.id"
              v-model="password"
              type="password"
              autocomplete="current-password"
              required
              :aria-describedby="f.describedby"
            />
          </NField>
          <p v-if="error" role="alert" class="text-sm font-medium text-red-600">{{ error }}</p>
          <NButton
            type="submit"
            size="lg"
            color="brand"
            :disabled="busy || !email || !password"
            class="w-full"
          >
            <NIcon v-if="busy" name="spinner" class="animate-spin" /> Continue
          </NButton>
          <button
            type="button"
            class="text-sm font-bold text-forest-500 underline underline-offset-4"
            @click="go('forgot')"
          >
            Set or reset your password
          </button>
        </form>

        <!-- 2a. First time: set up the authenticator -->
        <form v-else-if="step === 'enroll'" class="grid gap-5" novalidate @submit.prevent="onCode">
          <h1 class="font-display text-2xl font-semibold text-forest-900">
            Set up two-step sign-in
          </h1>
          <p class="text-sm text-base-600">
            The admin needs a code from an authenticator app (Google Authenticator, Microsoft
            Authenticator or 1Password). Scan this with the app, then type the 6-digit code it
            shows.
          </p>
          <div v-if="enrolment" class="flex flex-col items-center gap-3 rounded-2xl bg-base-50 p-4">
            <img
              :src="enrolment.qr"
              alt="QR code for your authenticator app"
              class="size-48 rounded-xl bg-base-0 p-2"
            />
            <details class="w-full text-sm">
              <summary class="cursor-pointer font-bold text-forest-500">
                Can't scan? Type a key instead
              </summary>
              <p class="mt-2 font-mono text-xs break-all text-base-900 select-all">
                {{ enrolment.secret }}
              </p>
            </details>
          </div>
          <p v-else class="text-sm text-base-550">Preparing your code…</p>
          <NField v-slot="f" label="6-digit code">
            <NInput
              :id="f.id"
              v-model="code"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength="6"
              :aria-describedby="f.describedby"
            />
          </NField>
          <p v-if="error" role="alert" class="text-sm font-medium text-red-600">{{ error }}</p>
          <NButton
            type="submit"
            size="lg"
            color="brand"
            :disabled="busy || code.length !== 6 || !enrolment"
            class="w-full"
          >
            <NIcon v-if="busy" name="spinner" class="animate-spin" /> Finish set-up
          </NButton>
        </form>

        <!-- 2b. The code -->
        <form v-else-if="step === 'mfa'" class="grid gap-5" novalidate @submit.prevent="onCode">
          <h1 class="font-display text-2xl font-semibold text-forest-900">Enter your code</h1>
          <p class="text-sm text-base-600">
            Open your authenticator app and type the 6-digit code for Bellvicks Admin.
          </p>
          <NField v-slot="f" label="6-digit code">
            <NInput
              :id="f.id"
              v-model="code"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength="6"
              :aria-describedby="f.describedby"
            />
          </NField>
          <p v-if="error" role="alert" class="text-sm font-medium text-red-600">{{ error }}</p>
          <NButton
            type="submit"
            size="lg"
            color="brand"
            :disabled="busy || code.length !== 6"
            class="w-full"
          >
            <NIcon v-if="busy" name="spinner" class="animate-spin" /> Sign in
          </NButton>
          <button
            type="button"
            class="text-sm font-bold text-forest-500 underline underline-offset-4"
            @click="go('password')"
          >
            Start again
          </button>
        </form>

        <!-- Forgot / set password -->
        <form
          v-else-if="step === 'forgot'"
          class="grid gap-5"
          novalidate
          @submit.prevent="onForgot"
        >
          <h1 class="font-display text-2xl font-semibold text-forest-900">
            Set or reset your password
          </h1>
          <template v-if="!resetSent">
            <p class="text-sm text-base-600">We'll email you a link to choose a new password.</p>
            <NField v-slot="f" label="Email">
              <NInput
                :id="f.id"
                v-model="email"
                type="email"
                autocomplete="username"
                :aria-describedby="f.describedby"
              />
            </NField>
            <p v-if="error" role="alert" class="text-sm font-medium text-red-600">{{ error }}</p>
            <NButton type="submit" size="lg" color="brand" :disabled="busy || !email" class="w-full"
              >Email me a link</NButton
            >
          </template>
          <p v-else role="status" class="rounded-2xl bg-mint-100 p-4 text-sm text-base-900">
            If that address has an admin account, a link is on its way. It expires in an hour.
          </p>
          <button
            type="button"
            class="text-sm font-bold text-forest-500 underline underline-offset-4"
            @click="go('password')"
          >
            Back to sign in
          </button>
        </form>
      </div>
      <p class="mt-6 text-center text-xs text-base-550">
        Staff only. Every sign-in and change is recorded.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Enrolment } from "../../domain/session-types";

const { signIn, startEnrolment, finishSignIn, requestReset, busy } = useAdminSession();
const route = useRoute();

type Step = "password" | "enroll" | "mfa" | "forgot";
const step = ref<Step>("password");
const email = ref("");
const password = ref("");
const code = ref("");
const factorId = ref("");
const enrolment = ref<Enrolment | null>(null);
const resetSent = ref(false);
const error = ref("");

function go(next: Step) {
  error.value = "";
  code.value = "";
  step.value = next;
}

async function onPassword() {
  error.value = "";
  try {
    const next = await signIn(email.value.trim(), password.value);
    password.value = ""; // don't keep it in memory longer than needed
    if (next.step === "mfa") {
      factorId.value = next.factorId;
      go("mfa");
    } else {
      go("enroll");
      enrolment.value = await startEnrolment();
      factorId.value = enrolment.value.factorId;
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Couldn't sign in.";
  }
}

async function onCode() {
  error.value = "";
  try {
    await finishSignIn(factorId.value, code.value.trim());
    const next = String(route.query.next ?? "");
    // Only ever return to an admin page (never an outside address).
    await navigateTo(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
  } catch (e) {
    error.value = e instanceof Error ? e.message : "That code didn't work.";
    code.value = "";
  }
}

async function onForgot() {
  error.value = "";
  try {
    await requestReset(email.value.trim());
    resetSent.value = true;
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Couldn't send the link.";
  }
}
</script>
