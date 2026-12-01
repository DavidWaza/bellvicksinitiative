<template>
  <div>
    <NuxtLink
      to="/admin/content/news"
      class="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-forest-500"
    >
      <NIcon name="arrowLeft" /> All posts
    </NuxtLink>

    <p v-if="!isNew && error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">
      {{ error.message }}
    </p>
    <p v-else-if="!isNew && (isLoading || !post)" class="text-sm text-base-550">
      Loading the post…
    </p>

    <template v-else>
      <AdPageHeader eyebrow="News & stories">
        {{ isNew ? "Write a post" : post!.title }}
        <template v-if="!isNew" #lead
          ><span class="font-mono">/news/{{ post!.slug }}</span></template
        >
        <template v-if="!isNew" #actions>
          <AdStatusBadge :label="STATUS_LABELS[post!.status]" :tone="STATUS_TONES[post!.status]" />
        </template>
      </AdPageHeader>

      <div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <form
          class="grid gap-4 rounded-2xl bg-base-0 p-5 shadow-soft"
          novalidate
          @submit.prevent="onSave"
        >
          <div class="grid gap-4 sm:grid-cols-2">
            <NField v-slot="f" label="Kind">
              <NSelect :id="f.id" v-model="form.kind" :options="[...POST_KIND_OPTIONS]" />
            </NField>
            <NField v-slot="f" label="Category" optional hint="e.g. Education, Health.">
              <NInput
                :id="f.id"
                v-model="form.category"
                maxlength="40"
                :aria-describedby="f.describedby"
              />
            </NField>
          </div>
          <NField v-slot="f" label="Title" :error="errors.title">
            <NInput :id="f.id" v-model="form.title" maxlength="160" :invalid="f.invalid" />
          </NField>
          <NField
            v-slot="f"
            label="Web address"
            :error="errors.slug"
            :hint="`bellvicksinitiative.org/news/${form.slug || '…'}`"
          >
            <NInput
              :id="f.id"
              v-model="form.slug"
              maxlength="100"
              class="font-mono"
              :invalid="f.invalid"
              :aria-describedby="f.describedby"
              @input="slugTouched = true"
            />
          </NField>
          <NField
            v-slot="f"
            label="Summary"
            :error="errors.excerpt"
            hint="One or two sentences, shown on the news cards."
          >
            <NTextarea
              :id="f.id"
              v-model="form.excerpt"
              :rows="2"
              maxlength="300"
              :aria-describedby="f.describedby"
            />
          </NField>
          <NField
            v-slot="f"
            label="The article"
            :error="errors.body"
            hint="Plain text. Leave a blank line between paragraphs."
          >
            <NTextarea
              :id="f.id"
              v-model="form.body"
              :rows="14"
              :aria-describedby="f.describedby"
            />
          </NField>
          <NField v-slot="f" label="Date published" :error="errors.publishedAt" class="max-w-xs">
            <NInput :id="f.id" v-model="form.publishedAt" type="date" :invalid="f.invalid" />
          </NField>
          <AdMediaPicker
            v-model="form.mediaId"
            :preview="post?.media ?? null"
            label="Photo (optional)"
          />
          <p v-if="form.kind === 'story'" class="rounded-xl bg-sun-100 p-3 text-sm">
            Stories about a child are shared only with their guardian's permission. Use first names
            only.
          </p>
          <div class="flex flex-wrap items-center gap-3">
            <NButton type="submit" color="brand" :disabled="busy"
              ><NIcon name="check" /> {{ isNew ? "Save as draft" : "Save" }}</NButton
            >
            <p
              v-if="Object.keys(errors).length"
              role="alert"
              class="text-sm font-medium text-red-600"
            >
              Please fix the highlighted fields.
            </p>
          </div>
        </form>

        <aside
          v-if="!isNew && post"
          class="grid gap-4 rounded-2xl bg-base-0 p-5 shadow-soft xl:sticky xl:top-6"
          aria-labelledby="pub-h"
        >
          <h2 id="pub-h" class="font-display text-lg font-semibold text-forest-900">
            On the website
          </h2>
          <p class="text-sm text-base-600">{{ STATUS_HELP[post.status] }}</p>
          <p
            v-if="post.status !== 'published' && readiness"
            class="rounded-xl bg-sun-100 p-3 text-sm"
          >
            {{ readiness }}
          </p>
          <div class="flex flex-wrap gap-2">
            <NButton
              v-if="post.status !== 'published'"
              size="sm"
              color="brand"
              :disabled="busy || Boolean(readiness)"
              @click="onStatus('published')"
              >Publish</NButton
            >
            <NButton
              v-if="post.status === 'published'"
              size="sm"
              variant="ghost"
              color="brand"
              :disabled="busy"
              @click="onStatus('draft')"
              >Unpublish</NButton
            >
            <NButton
              v-if="post.status !== 'archived'"
              size="sm"
              variant="ghost"
              color="brand"
              :disabled="busy"
              @click="onStatus('archived')"
              >Archive</NButton
            >
          </div>
          <NButton
            v-if="post.status === 'published'"
            :to="newsPostPath(post.slug)"
            target="_blank"
            size="sm"
            variant="ghost"
            color="brand"
            class="justify-self-start"
          >
            View on the website <NIcon name="external" />
          </NButton>
          <div class="border-t border-base-100 pt-4">
            <NButton size="sm" variant="ghost" color="danger" :disabled="busy" @click="onDelete"
              ><NIcon name="trash" /> Delete this post</NButton
            >
          </div>
        </aside>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { newsPostPath } from "~/shared/site-routes";
import type { StatusTone } from "~/utils/status";
import { slugify } from "~/shared/slug";
import {
  POST_KIND_OPTIONS,
  postPublishProblem,
  postSchema,
  type PublishStatus,
} from "../../domain/content-forms";
import type { AdminPost } from "../../domain/content-types";

const props = defineProps<{ id: string }>();
const isNew = computed(() => props.id === "new");
const { post, isLoading, error, busy, create, save, setStatus, remove } = useAdminPost(() =>
  isNew.value ? "" : props.id,
);

const STATUS_LABELS: Record<PublishStatus, string> = {
  draft: "Draft",
  published: "On the website",
  archived: "Archived",
};
const STATUS_TONES: Record<PublishStatus, StatusTone> = {
  draft: "attention",
  published: "success",
  archived: "neutral",
};
const STATUS_HELP: Record<PublishStatus, string> = {
  draft: "A draft: only staff can see it.",
  published: "Published. Changes appear within about a minute.",
  archived: "Archived: hidden from the website.",
};

const today = () => new Date().toISOString().slice(0, 10);
const toForm = (p: AdminPost | null | undefined) => ({
  kind: p?.kind ?? "news",
  title: p?.title ?? "",
  slug: p?.slug ?? "",
  category: p?.category ?? "",
  excerpt: p?.excerpt ?? "",
  body: p?.body ?? "",
  publishedAt: p?.publishedAt ?? today(),
  mediaId: p?.mediaId ?? null,
});
const form = reactive(toForm(post.value));
watch(
  () => post.value?.updatedAt,
  () => Object.assign(form, toForm(post.value)),
);
const slugTouched = ref(!isNew.value);
watch(
  () => form.title,
  (t) => {
    if (!slugTouched.value) form.slug = slugify(t);
  },
);

const readiness = computed(() => postPublishProblem({ ...form }));
const errors = ref<Record<string, string>>({});
const fail = (title: string, e: unknown) =>
  push.error({ title, message: e instanceof Error ? e.message : "" });

async function onSave() {
  const checked = await checkForm(postSchema, form);
  errors.value = "errors" in checked ? checked.errors : {};
  if (!("value" in checked)) return;
  try {
    if (isNew.value) {
      const id = await create(checked.value);
      push.success({ title: "Draft saved", message: "Publish it when it's ready." });
      await navigateTo(`/admin/content/news/${id}`, { replace: true });
    } else {
      await save(checked.value);
      push.success({ title: "Saved", message: "" });
    }
  } catch (e) {
    fail("Couldn't save", e);
  }
}
async function onStatus(status: PublishStatus) {
  try {
    await setStatus(status);
    push.success({
      title:
        status === "published" ? "Published" : status === "archived" ? "Archived" : "Unpublished",
      message: "",
    });
  } catch (e) {
    fail("Couldn't change it", e);
  }
}
async function onDelete() {
  if (!window.confirm("Delete this post? This can't be undone.")) return;
  try {
    await remove();
    push.success({ title: "Post deleted", message: "" });
    await navigateTo("/admin/content/news", { replace: true });
  } catch (e) {
    fail("Couldn't delete it", e);
  }
}
</script>
