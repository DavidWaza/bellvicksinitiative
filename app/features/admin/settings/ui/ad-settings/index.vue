<template>
  <div>
    <AdPageHeader eyebrow="Owner and admin">
      Settings
      <template #lead>
        Prices, fees and inboxes. Checkout uses a new price at once; the website shows it within
        about a minute. No redeploy needed.
      </template>
    </AdPageHeader>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading || !settings" class="text-sm text-base-550">Loading settings…</p>

    <div v-else class="grid gap-6">
      <form
        v-for="group in SETTING_GROUPS"
        :key="group.id"
        class="rounded-2xl bg-base-0 p-5 shadow-soft"
        novalidate
        :aria-labelledby="`group-${group.id}`"
        @submit.prevent="onSave(group)"
      >
        <h2 :id="`group-${group.id}`" class="font-display text-lg font-semibold text-forest-900">
          {{ group.title }}
        </h2>
        <p class="mt-1 text-sm text-base-600">{{ group.lead }}</p>
        <p
          v-if="group.id === 'inboxes' && !settings.canEditInboxes"
          class="mt-3 rounded-xl bg-sun-100 p-3 text-sm"
        >
          Only the owner can change where emails go.
        </p>

        <div class="mt-4 grid gap-4 md:grid-cols-2">
          <NField
            v-for="field in group.fields"
            :key="field.key"
            v-slot="f"
            :label="field.label"
            :hint="hintFor(field)"
            :error="errors[field.key]"
          >
            <div class="flex items-center gap-2">
              <span
                v-if="kindOf(field.key) === 'money'"
                class="font-medium text-base-500"
                aria-hidden="true"
                >₦</span
              >
              <NInput
                :id="f.id"
                v-model="form[field.key]"
                :type="kindOf(field.key) === 'email' ? 'email' : 'number'"
                :inputmode="kindOf(field.key) === 'email' ? 'email' : 'numeric'"
                :min="defOf(field.key)?.min"
                :max="defOf(field.key)?.max"
                step="1"
                :placeholder="placeholderFor(field.key)"
                :disabled="kindOf(field.key) === 'email' && !settings.canEditInboxes"
                :invalid="f.invalid"
                :aria-describedby="f.describedby"
              />
              <span v-if="field.unit" class="shrink-0 text-sm text-base-600">{{ field.unit }}</span>
            </div>
          </NField>
        </div>

        <div class="mt-5 flex flex-wrap items-center gap-3">
          <NButton
            type="submit"
            size="sm"
            :disabled="
              saving ||
              !changedIn(group).length ||
              (group.id === 'inboxes' && !settings.canEditInboxes)
            "
          >
            <NIcon name="check" /> Save {{ group.title.toLowerCase() }}
          </NButton>
          <span v-if="changedIn(group).length" class="text-sm text-base-600">
            {{ changedIn(group).length }} unsaved change{{
              changedIn(group).length === 1 ? "" : "s"
            }}
          </span>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatMoney } from "~/utils/format-money";
import { parseSetting, settingDef, type InboxName, type SettingKey } from "~/shared/site-settings";
import { SETTING_GROUPS, type SettingField, type SettingGroup } from "../../domain/settings-groups";

const { settings, isLoading, error, saving, save } = useAdminSettings();

const defOf = (key: string) => settingDef(key);
const kindOf = (key: string) => settingDef(key)?.kind;
const inboxOf = (key: string) => key.replace("email.inbox.", "") as InboxName;

/** The boxes hold text; "" means "not set" for money and "use Vercel's" for inboxes. */
const asText = (v: number | string | null | undefined) =>
  v === null || v === undefined ? "" : String(v);
const form = reactive<Record<string, string>>({});
const loaded = computed<Record<string, string>>(() =>
  Object.fromEntries(Object.entries(settings.value?.values ?? {}).map(([k, v]) => [k, asText(v)])),
);
watch(loaded, (values) => Object.assign(form, values), { immediate: true });

const errors = ref<Record<string, string>>({});
const changedIn = (group: SettingGroup) =>
  group.fields.map((f) => f.key).filter((k) => (form[k] ?? "") !== (loaded.value[k] ?? ""));

function placeholderFor(key: SettingKey) {
  if (kindOf(key) === "email") return settings.value?.inboxFallbacks[inboxOf(key)] || "Not set";
  if (kindOf(key) === "money") return "Not set";
  return "";
}
function hintFor(field: SettingField) {
  if (kindOf(field.key) !== "money") return field.hint;
  const v = loaded.value[field.key];
  const now = v === "" ? "Not set" : Number(v) === 0 ? "Free" : formatMoney(Number(v));
  return `Now: ${now}. ${field.hint}`;
}

async function onSave(group: SettingGroup) {
  const keys = changedIn(group);
  errors.value = {};
  // Same checks as the server (app/shared/site-settings.ts), so mistakes show beside the box.
  for (const key of keys) {
    const parsed = parseSetting(settingDef(key)!, form[key]);
    if ("error" in parsed) errors.value[key] = parsed.error;
  }
  if (Object.keys(errors.value).length) return;
  try {
    const { changed } = await save(Object.fromEntries(keys.map((k) => [k, form[k] ?? ""])));
    push.success({
      title: `${group.title} saved`,
      message: `${changed.length} change${changed.length === 1 ? "" : "s"}.`,
    });
  } catch (e) {
    push.error({
      title: "Couldn't save",
      message: e instanceof Error ? e.message : "Please try again.",
    });
  }
}
</script>
