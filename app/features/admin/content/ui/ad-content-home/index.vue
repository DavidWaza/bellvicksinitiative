<template>
  <div>
    <AdPageHeader eyebrow="Content">
      Homepage &amp; About
      <template #lead>
        Each box below says where it appears on the website.
        <strong>Real facts only.</strong> Anything left empty isn't shown. Press
        <strong>Save</strong> at the bottom; changes appear within about a minute.
      </template>
      <template #actions>
        <NButton to="/" target="_blank" size="sm" variant="ghost" color="brand"
          >View the homepage <NIcon name="external"
        /></NButton>
      </template>
    </AdPageHeader>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading || !home" class="text-sm text-base-550">Loading…</p>

    <form v-else class="grid gap-6" novalidate @submit.prevent="onSave">
      <!-- Impact figures -------------------------------------------------------------------->
      <section class="rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="impact-h">
        <AdWhere
          page="Homepage"
          place="the white band of figures under the “What we stand for” cards"
          to="/#impact"
        />
        <h2 id="impact-h" class="font-display mt-2 text-lg font-semibold text-forest-900">
          Impact figures
        </h2>
        <p class="mt-1 text-sm text-base-600">
          Whole numbers. Leave a box empty to hide that figure; the band shows once any figure is
          filled in. (0 is shown as “0”.)
        </p>
        <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <NField
            v-for="f in IMPACT_FIGURES"
            :key="f.id"
            v-slot="fld"
            :label="f.label"
            :error="errors[`impact.${f.id}`]"
          >
            <NInput
              :id="fld.id"
              v-model="form.impact[f.id]"
              type="number"
              min="0"
              step="1"
              inputmode="numeric"
              placeholder="Not shown"
              :invalid="fld.invalid"
            />
          </NField>
        </div>
      </section>

      <!-- Featured story ----------------------------------------------------------------------->
      <section class="grid gap-5 rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="story-h">
        <div>
          <AdWhere
            page="Homepage"
            place="“Featured story: Small steps. Big dreams.”, after the causes"
            to="/#featured-story"
          />
          <h2 id="story-h" class="font-display mt-2 text-lg font-semibold text-forest-900">
            Featured story
          </h2>
          <p class="mt-1 text-sm text-base-600">
            A real story, shared with permission (a guardian's, for a child). The section appears
            once all four parts below are filled in.
          </p>
          <p
            :class="
              cn(
                'mt-3 rounded-xl px-3 py-2 text-sm font-bold',
                storyGaps.length ? 'bg-yellow-50 text-yellow-600' : 'bg-forest-50 text-forest-500',
              )
            "
            role="status"
          >
            <template v-if="storyGaps.length"
              >Not on the homepage yet: add {{ listWords(storyGaps) }}.</template
            >
            <template v-else>Ready: this story shows on the homepage once saved.</template>
          </p>
        </div>

        <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div class="grid content-start gap-4">
            <AdMediaPicker
              v-model="form.story.mediaId"
              :preview="home.story.media"
              label="① Photo: the round picture on the left (needed for the story to show)"
              @change="(m) => (storyPhoto = m)"
            />
            <NField
              v-slot="f"
              label="② Introduction: the text under the heading"
              hint="One or two sentences."
              :error="errors['story.intro']"
            >
              <NTextarea
                :id="f.id"
                v-model="form.story.intro"
                :rows="3"
                maxlength="600"
                :aria-describedby="f.describedby"
              />
            </NField>
            <NField
              v-slot="f"
              label="③ Quote: in the green card, in handwriting"
              hint="Their own words, without quotation marks."
              :error="errors['story.quote']"
            >
              <NTextarea
                :id="f.id"
                v-model="form.story.quote"
                :rows="2"
                maxlength="400"
                :aria-describedby="f.describedby"
              />
            </NField>
            <NField
              v-slot="f"
              label="④ Who said it: under the quote"
              hint="e.g. “Halima, 9, Keffi”: first name only for children."
              :error="errors['story.attribution']"
            >
              <NInput
                :id="f.id"
                v-model="form.story.attribution"
                maxlength="80"
                :aria-describedby="f.describedby"
              />
            </NField>
          </div>

          <figure class="grid content-start gap-2">
            <figcaption class="text-sm font-bold text-base-900">
              Preview: how it looks on the homepage
            </figcaption>
            <div
              class="grid max-w-3xl items-center gap-4 rounded-2xl bg-base-50 p-4 sm:grid-cols-[minmax(0,220px)_1fr]"
              aria-hidden="true"
            >
              <div class="relative mx-auto w-full max-w-[220px]">
                <NBlobImage
                  :src="storyPhoto?.url"
                  :alt="storyPhoto?.alt ?? ''"
                  :consent="previewConsent"
                  mask="blob-1"
                  sizes="xs:60vw md:240px"
                  class="aspect-[1.1] w-full"
                />
                <span class="absolute top-1 left-1 rounded-full bg-base-0 px-2 text-xs font-bold"
                  >①</span
                >
              </div>
              <div class="grid gap-3">
                <p class="text-[10px] font-bold tracking-widest text-accent-700 uppercase">
                  Featured story
                </p>
                <p class="font-display text-xl leading-tight font-semibold text-forest-900">
                  Small steps. <span class="text-accent-600">Big dreams.</span>
                </p>
                <p class="text-xs text-base-600">
                  <span class="font-bold">② </span
                  >{{ form.story.intro || "Your introduction appears here." }}
                </p>
                <div class="rounded-2xl bg-mint-100 p-3">
                  <p class="font-hand text-lg leading-tight text-base-900">
                    <span class="font-sans text-xs font-bold">③ </span
                    >{{ form.story.quote || "The quote appears here." }}
                  </p>
                  <p class="mt-1 text-xs text-base-550">
                    <span class="font-bold">④ </span>— {{ form.story.attribution || "Who said it" }}
                  </p>
                </div>
              </div>
            </div>
            <p v-if="storyPhoto && previewConsent === 'pending'" class="text-xs text-yellow-600">
              This photo shows a child without recorded consent, so the website won't show it.
              Record the consent in Photos, or choose another photo.
            </p>
          </figure>
        </div>
      </section>

      <!-- Registration (About page) ---------------------------------------------------------->
      <section class="rounded-2xl bg-base-0 p-5 shadow-soft" aria-labelledby="cac-h">
        <AdWhere
          page="About page"
          place="the line at the very bottom, under the partners"
          to="/about#registration"
        />
        <h2 id="cac-h" class="font-display mt-2 text-lg font-semibold text-forest-900">
          Registration number
        </h2>
        <NField
          v-slot="f"
          label="CAC registration number"
          hint="Shown as “Registered with the Corporate Affairs Commission, Nigeria: …” once filled in."
          :error="errors.cacNumber"
          class="mt-3 max-w-xl"
        >
          <NInput
            :id="f.id"
            v-model="form.cacNumber"
            maxlength="30"
            :aria-describedby="f.describedby"
          />
        </NField>
      </section>

      <div
        class="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-3 rounded-2xl border border-base-150 bg-base-0/95 px-4 py-3 shadow-soft backdrop-blur"
      >
        <NButton type="submit" color="brand" :disabled="saving || !dirty"
          ><NIcon name="check" /> Save</NButton
        >
        <p v-if="Object.keys(errors).length" role="alert" class="text-sm font-medium text-red-600">
          Please fix the highlighted fields.
        </p>
        <p v-else-if="dirty" class="text-sm font-bold text-yellow-600" role="status">
          You have unsaved changes.
        </p>
        <p v-else class="text-sm text-base-600" role="status">Everything is saved.</p>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { IMPACT_FIGURES } from "~/shared/site-content";
import { homeSchema, storyMissing } from "../../domain/content-forms";
import type { AdminHome, MediaRef } from "../../domain/content-types";

const { home, isLoading, error, saving, save } = useAdminHomeContent();

const toForm = (h: AdminHome | undefined) => ({
  impact: Object.fromEntries(
    IMPACT_FIGURES.map((f) => [f.id, h?.impact[f.id] == null ? "" : String(h.impact[f.id])]),
  ) as Record<string, string>,
  story: {
    intro: h?.story.intro ?? "",
    quote: h?.story.quote ?? "",
    attribution: h?.story.attribution ?? "",
    mediaId: h?.story.mediaId ?? null,
  },
  cacNumber: h?.cacNumber ?? "",
});
const form = reactive(toForm(home.value));
const storyPhoto = ref<MediaRef | null>(home.value?.story.media ?? null);

/** Unsaved = the form differs from what the server last sent. */
const dirty = computed(() => JSON.stringify(form) !== JSON.stringify(toForm(home.value)));

// A background refresh (e.g. coming back from another tab) never wipes changes not saved yet:
// the form only follows the server when it still matched the server's previous version, or
// right after saving (the server keeps the tidied text).
let justSaved = false;
watch(home, (h, before) => {
  if (!justSaved && JSON.stringify(form) !== JSON.stringify(toForm(before))) return;
  justSaved = false;
  Object.assign(form, toForm(h));
  storyPhoto.value = h?.story.media ?? null;
});

const previewConsent = computed(() =>
  !storyPhoto.value || (storyPhoto.value.showsChild && storyPhoto.value.consent !== "granted")
    ? "pending"
    : "granted",
);
const storyGaps = computed(() => storyMissing(form.story, storyPhoto.value));
const listWords = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

// Leaving with unsaved changes asks first (in the admin, and when closing the tab).
onBeforeRouteLeave(() =>
  dirty.value ? window.confirm("You have unsaved changes. Leave without saving?") : true,
);
const warnUnload = (e: BeforeUnloadEvent) => {
  if (dirty.value) e.preventDefault();
};
onMounted(() => window.addEventListener("beforeunload", warnUnload));
onBeforeUnmount(() => window.removeEventListener("beforeunload", warnUnload));

const errors = ref<Record<string, string>>({});
async function onSave() {
  const checked = await checkForm(homeSchema, form);
  errors.value = "errors" in checked ? checked.errors : {};
  if (!("value" in checked)) return;
  try {
    justSaved = true;
    await save(checked.value);
    push.success({
      title: "Saved",
      message: storyGaps.value.length
        ? `The website updates within about a minute. The featured story still needs ${listWords(storyGaps.value)}.`
        : "The website updates within about a minute.",
    });
  } catch (e) {
    justSaved = false;
    push.error({ title: "Couldn't save", message: e instanceof Error ? e.message : "" });
  }
}
</script>
