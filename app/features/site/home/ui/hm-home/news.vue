<template>
  <NSection tone="cream" labelledby="news-title" class="cv-auto pt-4 md:pt-8">
    <NContainer>
      <div class="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <NEyebrow v-reveal>Latest news &amp; stories</NEyebrow>
          <NHeading id="news-title" v-reveal="1" class="mt-4 text-forest-900">
            Updates from the
            <NHeadingHighlight tone="accent">field</NHeadingHighlight>
          </NHeading>
        </div>
        <NButton :to="ROUTES.news" variant="link" color="brand">
          View all news <NIcon name="arrowRight" />
        </NButton>
      </div>

      <ul role="list" class="mt-10 grid gap-5 md:grid-cols-3">
        <li v-for="(post, i) in posts" :key="post.id" v-reveal="i" class="flex">
          <NCard class="relative w-full transition-shadow hover:shadow-lg">
            <article class="flex flex-1 flex-col">
              <NCardMedia>
                <NBlobImage
                  :image="post.image"
                  mask="none"
                  sizes="xs:100vw sm:100vw md:33vw"
                  class="absolute inset-0"
                />
              </NCardMedia>
              <NCardBody>
                <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-base-550">
                  <NBadge v-if="post.category" tone="sky">{{ post.category }}</NBadge>
                  <time :datetime="toIsoDate(post.publishedAt)">
                    {{ formatDisplayDate(post.publishedAt) }}
                  </time>
                </div>
                <h3 class="font-display text-xl leading-tight font-semibold text-forest-900">
                  <!-- The whole card opens the preview (stretched button). -->
                  <button
                    type="button"
                    class="cursor-pointer text-left after:absolute after:inset-0 hover:underline"
                    aria-haspopup="dialog"
                    @click="open = post"
                  >
                    {{ post.title }}
                  </button>
                </h3>
                <p v-if="post.excerpt" class="line-clamp-3 text-sm text-base-550">
                  {{ post.excerpt }}
                </p>
                <span
                  aria-hidden="true"
                  class="mt-auto inline-flex min-h-11 items-center gap-1.5 font-bold text-forest-500 underline decoration-2 underline-offset-4"
                >
                  Read more <NIcon name="arrowRight" />
                </span>
              </NCardBody>
            </article>
          </NCard>
        </li>
      </ul>
    </NContainer>

    <NPostPreview :post="preview" @close="open = null" />
  </NSection>
</template>

<script setup lang="ts">
import { formatDisplayDate, toIsoDate } from "~/utils/date-formatters";
import { ROUTES } from "~/shared/site-routes";
import type { HomeNewsPost } from "../../domain/home-types";

defineProps<{ posts: HomeNewsPost[] }>();

/** The post opened in the preview (null = closed). */
const open = ref<HomeNewsPost | null>(null);
const preview = computed(() =>
  open.value
    ? {
        slug: open.value.id,
        title: open.value.title,
        category: open.value.category,
        publishedAt: open.value.publishedAt,
        excerpt: open.value.excerpt,
        image: open.value.image,
        href: open.value.href,
      }
    : null,
);
</script>
