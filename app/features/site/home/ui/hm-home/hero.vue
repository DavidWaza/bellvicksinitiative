<template>
  <NSection
    tone="cream"
    spacing="none"
    labelledby="hero-title"
    class="overflow-hidden pt-8 pb-14 md:pt-12 lg:pt-14 lg:pb-20"
  >
    <NContainer
      class="grid items-center gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-10"
    >
      <!-- Left: structured core -->
      <div>
        <NEyebrow>{{ hero.eyebrow }}</NEyebrow>
        <NHeading id="hero-title" as="h1" size="display" class="mt-5 text-forest-900">
          {{ hero.headlineLead }}
          <NHeadingHighlight tone="accent">{{ hero.highlight }}</NHeadingHighlight
          >{{ hero.headlineTail }}
        </NHeading>
        <p class="mt-6 max-w-xl text-lg text-base-550">{{ hero.supporting }}</p>

        <div class="mt-8 flex items-center gap-2 min-[360px]:gap-2.5 sm:gap-3">
          <NButton
            :to="ROUTES.donate"
            size="lg"
            class="h-12 px-3 text-sm min-[360px]:px-4 min-[360px]:text-[0.9375rem] sm:h-14 sm:px-8 sm:text-lg"
          >
            <NIcon name="heart" weight="fill" /> Send Relief
          </NButton>
          <!-- Jumps to the causes below; with none published yet, to what we do instead. -->
          <NButton
            :to="hasCauses ? '#causes' : ROUTES.whatWeDo"
            size="lg"
            variant="ghost"
            color="brand"
            class="h-12 px-3 text-sm min-[360px]:px-4 min-[360px]:text-[0.9375rem] sm:h-14 sm:px-8 sm:text-lg"
          >
            {{ hasCauses ? "See our causes" : "See what we do" }}
            <NIcon
              name="play"
              weight="fill"
              size="1.5em"
              class="hidden text-accent-600 min-[360px]:block"
            />
          </NButton>
        </div>

        <div class="mt-8 flex items-center gap-4">
          <NuxtLink
            to="#get-involved"
            class="inline-flex min-h-11 items-center text-sm font-bold text-forest-500 underline decoration-2 underline-offset-4 hover:decoration-transparent"
          >
            Join our volunteer network
          </NuxtLink>
        </div>
      </div>

      <!-- Right: a wide photo of children in a wavy frame, with a spark and a handwritten note
           (docs/inspiration/inspo-brightpath.webp). -->
      <!-- Fills its column and, on wide screens, runs into the page margin (the section clips it). -->
      <div class="relative w-full pt-10 md:pt-12 lg:w-[calc(100%+2.5rem)] xl:w-[calc(100%+5rem)]">
        <NBlobImage
          :src="hero.image.src"
          :alt="hero.image.alt"
          :consent="hero.image.consent"
          mask="wave"
          focus="56% 40%"
          preload
          sizes="xs:100vw sm:100vw md:100vw lg:62vw xl:900px"
          class="aspect-[1.45] w-full bg-accent-100 lg:aspect-[1.42]"
        />

        <NDoodleSpark class="absolute top-2 left-[5%] w-12 -rotate-12 text-sun-500 md:w-16" />
        <p
          aria-hidden="true"
          class="font-hand absolute top-0 right-[3%] flex rotate-[-7deg] items-start gap-1 text-[1.7rem] leading-[0.95] text-forest-900 md:-top-2 md:text-[2.4rem]"
        >
          <span>Better<br />together</span>
          <NDoodleHeart class="mt-6 w-7 text-forest-500 md:w-10" />
        </p>
      </div>
    </NContainer>
  </NSection>
</template>

<script setup lang="ts">
import { ROUTES } from "~/shared/site-routes";
import type { HomeHero } from "../../domain/home-types";

defineProps<{ hero: HomeHero; hasCauses: boolean }>();
</script>
