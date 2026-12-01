<template>
  <article>
    <NSection tone="cream" spacing="none" labelledby="post-title" class="pt-8 pb-12 md:pb-16">
      <NContainer>
        <div class="mx-auto max-w-3xl">
          <NBreadcrumbs
            :items="[
              { label: 'News', to: ROUTES.news },
              ...(post.kind === 'story' ? [{ label: 'Stories', to: ROUTES.story }] : []),
              { label: post.title },
            ]"
          />
          <div class="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-base-550">
            <NBadge v-if="post.category" tone="sky">{{ post.category }}</NBadge>
            <time :datetime="toIsoDate(post.publishedAt)">{{
              formatDisplayDate(post.publishedAt)
            }}</time>
          </div>
          <h1
            id="post-title"
            class="font-display mt-3 text-4xl leading-tight font-semibold text-forest-900 md:text-5xl"
          >
            {{ post.title }}
          </h1>
          <p v-if="post.excerpt" class="mt-4 text-xl text-base-600">{{ post.excerpt }}</p>
        </div>
      </NContainer>
    </NSection>

    <NSection tone="white" spacing="sm" :aria-label="post.title">
      <NContainer>
        <div class="mx-auto max-w-3xl">
          <NBlobImage
            v-if="post.image.src"
            :image="post.image"
            mask="none"
            preload
            sizes="xs:92vw sm:92vw md:768px"
            class="mb-8 aspect-[16/9] overflow-hidden rounded-3xl"
          />
          <div class="grid gap-5 text-lg leading-relaxed text-base-900">
            <p v-for="(para, i) in post.body" :key="i">{{ para }}</p>
          </div>
          <div class="mt-10 flex flex-wrap gap-3 border-t border-base-150 pt-6">
            <NButton
              :to="post.kind === 'story' ? ROUTES.story : ROUTES.news"
              variant="ghost"
              color="brand"
            >
              <NIcon name="arrowLeft" /> {{ post.kind === "story" ? "All stories" : "All news" }}
            </NButton>
            <NButton :to="ROUTES.donate" color="primary">Support our work</NButton>
          </div>
        </div>
      </NContainer>
    </NSection>
  </article>
</template>

<script setup lang="ts">
import { ROUTES } from "~/shared/site-routes";
import { formatDisplayDate, toIsoDate } from "~/utils/date-formatters";
import type { PostDetail } from "../../domain/news-types";

/**
 * One article, written in the admin. The text is plain paragraphs (no HTML from the database
 * is ever rendered). A photo that shows a child appears only once its consent is granted.
 */
defineProps<{ post: PostDetail }>();
</script>
