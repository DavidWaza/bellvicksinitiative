<template>
  <form
    class="grid gap-3 rounded-2xl bg-base-0 p-4 shadow-soft"
    novalidate
    @submit.prevent="onSave"
  >
    <div class="grid gap-3 sm:grid-cols-2">
      <NField v-slot="f" label="Name" :error="errors.name">
        <NInput :id="f.id" v-model="form.name" maxlength="80" :invalid="f.invalid" />
      </NField>
      <NField v-slot="f" label="Role" optional hint="e.g. “Programmes Lead”.">
        <NInput :id="f.id" v-model="form.role" maxlength="80" :aria-describedby="f.describedby" />
      </NField>
      <NField v-slot="f" label="Shown">
        <NSelect :id="f.id" v-model="form.status" :options="VISIBILITY_OPTIONS" />
      </NField>
      <NField v-slot="f" label="Order" hint="Lower numbers first.">
        <NInput
          :id="f.id"
          v-model="form.sort"
          type="number"
          min="0"
          step="1"
          :aria-describedby="f.describedby"
        />
      </NField>
    </div>
    <NField
      v-slot="f"
      label="Biography"
      optional
      hint="Shown on the About page under their name. Leave a blank line between paragraphs."
      :error="errors.bio"
    >
      <NTextarea
        :id="f.id"
        v-model="form.bio"
        :rows="6"
        maxlength="4000"
        :invalid="f.invalid"
        :aria-describedby="f.describedby"
      />
    </NField>
    <AdMediaPicker v-model="form.mediaId" :preview="item?.media ?? null" label="Photo (optional)" />
    <div class="flex flex-wrap gap-2">
      <NButton type="submit" size="sm" color="brand" :disabled="saving">
        <NIcon :name="item ? 'check' : 'plus'" /> {{ item ? "Save" : "Add team member" }}
      </NButton>
      <NButton
        v-if="item"
        type="button"
        size="sm"
        variant="ghost"
        color="danger"
        :disabled="saving"
        @click="emit('remove')"
      >
        <NIcon name="trash" /> Remove
      </NButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import {
  teamMemberSchema,
  VISIBILITY_OPTIONS,
  type TeamMemberInput,
} from "../../domain/content-forms";
import type { AdminTeamMember } from "../../domain/content-types";

/** One team member, edited in place. Without `item` it's the "add" form. */
const props = defineProps<{ item?: AdminTeamMember; saving: boolean }>();
const emit = defineEmits<{ save: [input: TeamMemberInput, done: () => void]; remove: [] }>();

const toForm = (m?: AdminTeamMember) => ({
  name: m?.name ?? "",
  role: m?.role ?? "",
  bio: m?.bio ?? "",
  mediaId: m?.mediaId ?? null,
  status: m?.status ?? "published",
  sort: String(m?.sort ?? 0),
});
const form = reactive(toForm(props.item));
watch(
  () => props.item,
  (m) => Object.assign(form, toForm(m)),
);

const errors = ref<Record<string, string>>({});
async function onSave() {
  const checked = await checkForm(teamMemberSchema, form);
  errors.value = "errors" in checked ? checked.errors : {};
  if ("value" in checked)
    emit("save", checked.value, () => !props.item && Object.assign(form, toForm()));
}
</script>
