<template>
  <div>
    <AdPageHeader eyebrow="Content">
      News &amp; stories
      <template #lead
        >Articles for the News and Stories pages. Drafts stay hidden until published.</template
      >
      <template #actions>
        <NButton to="/admin/content/news/new" size="sm" color="brand"
          ><NIcon name="plus" /> Write a post</NButton
        >
      </template>
    </AdPageHeader>

    <div class="mb-4 grid gap-3 rounded-2xl bg-base-0 p-4 shadow-soft sm:grid-cols-2">
      <label class="grid gap-1 text-xs font-bold text-base-600">
        Status
        <NSelect v-model="status" :options="STATUS_FILTERS" />
      </label>
      <label class="grid gap-1 text-xs font-bold text-base-600">
        Kind
        <NSelect v-model="kind" :options="KIND_FILTERS" />
      </label>
    </div>

    <p v-if="error" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">{{ error.message }}</p>
    <p v-else-if="isLoading" class="text-sm text-base-550">Loading posts…</p>
    <NEmptyState v-else-if="!posts.length" icon="news" tone="sky" title="No posts here">
      {{
        status || kind ? "Nothing matches these filters." : "Write the first news post or story."
      }}
      <template #actions>
        <NButton to="/admin/content/news/new" size="sm" color="brand"
          ><NIcon name="plus" /> Write a post</NButton
        >
      </template>
    </NEmptyState>
    <div
      v-else
      :class="
        cn(
          'overflow-x-auto rounded-2xl bg-base-0 shadow-soft transition-opacity',
          isFetching && 'opacity-60',
        )
      "
    >
      <table class="w-full min-w-160 text-left text-sm">
        <thead class="border-b border-base-150 text-xs tracking-wider text-base-550 uppercase">
          <tr>
            <th class="px-4 py-3">Title</th>
            <th class="px-4 py-3">Kind</th>
            <th class="px-4 py-3">Status</th>
            <th class="px-4 py-3">Date</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="p in posts"
            :key="p.id"
            class="border-b border-base-100 last:border-0 hover:bg-base-50"
          >
            <td class="px-4 py-3">
              <NuxtLink
                :to="`/admin/content/news/${p.id}`"
                class="font-bold text-forest-500 underline-offset-4 hover:underline"
                >{{ p.title }}</NuxtLink
              >
              <p class="font-mono text-xs text-base-550">/news/{{ p.slug }}</p>
            </td>
            <td class="px-4 py-3">{{ p.kind === "story" ? "Story" : "News" }}</td>
            <td class="px-4 py-3">
              <AdStatusBadge :label="STATUS_LABELS[p.status]" :tone="STATUS_TONES[p.status]" />
            </td>
            <td class="px-4 py-3 text-xs whitespace-nowrap text-base-600">
              {{ p.publishedAt ? formatDisplayDate(p.publishedAt) : "—" }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <AdPagination
      v-model:page="page"
      v-model:page-size="pageSize"
      :total="total"
      :loading="isFetching"
      label="posts"
    />
  </div>
</template>

<script setup lang="ts">
import { formatDisplayDate } from "~/utils/date-formatters";
import type { StatusTone } from "~/utils/status";
import type { PublishStatus } from "../../domain/content-forms";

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
const STATUS_FILTERS = [
  { value: "", label: "All statuses" },
  ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
];
const KIND_FILTERS = [
  { value: "", label: "News and stories" },
  { value: "news", label: "News" },
  { value: "story", label: "Stories" },
];

const status = ref("");
const kind = ref("");
const filters = computed(() => ({
  status: status.value as PublishStatus | "",
  kind: kind.value as "news" | "story" | "",
}));
const { page, pageSize } = useAdminPaging(filters);
const { posts, total, servedPage, isLoading, isFetching, error } = useAdminPosts(
  computed(() => ({ ...filters.value, page: page.value, pageSize: pageSize.value })),
);
useServedPage(page, servedPage);
</script>
