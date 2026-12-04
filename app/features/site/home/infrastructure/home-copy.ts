import { ROUTES } from "~/shared/site-routes";
import { TODO_CONTENT } from "~/shared/todo-content";
import type { HomeContent } from "../domain/home-types";
import { photo } from "~/shared/photos";

/**
 * Homepage copy: the fixed wording, from the current bellvicksinitiative.org. Everything staff
 * edit in the admin (impact figures, the causes, the story, news and testimonials) is
 * TODO_CONTENT (or empty) here and is filled in from GET /api/public/content by
 * services/home-service-http-adapter.ts. Nothing is invented: what isn't filled in yet shows as
 * "content needed" in development and is hidden in production (domain/home-sections.ts).
 */
export const HOME_COPY: HomeContent = {
  hero: {
    eyebrow: "Bellvicks Global Aid Initiative",
    headlineLead: "The future we want to see in",
    highlight: "Africa",
    headlineTail: ".",
    supporting:
      "A world where every child and vulnerable person has access to education, opportunity and the resources they need to thrive.",
    // Wide group photo in a wavy frame (docs/inspiration/inspo-brightpath.webp). Stock stand-in
    // until a real, consented Bellvicks photo of children together is added at this slot.
    image: photo(
      "/images/home/hero-children.jpg",
      "boysInUniform",
      "Children from our programmes smiling together",
    ),
  },

  partners: [
    { name: "Auto Credit", logo: "/partners/auto-credit" },
    { name: "Ville Infinity Homes", logo: "/partners/ville-infinity-homes" },
    { name: "Alliance Hospital Abuja", logo: "/partners/alliance-hospital" },
    { name: "Birthright Properties", logo: "/partners/birthright-properties" },
  ],

  values: [
    {
      id: "transparent",
      title: "Transparent",
      description: "We are open about where support goes and what it achieves.",
      icon: "transparent",
      tone: "sky",
    },
    {
      id: "accountable",
      title: "Accountable",
      description: "We answer to the children, families and partners we serve.",
      icon: "accountable",
      tone: "mint",
    },
    {
      id: "community-led",
      title: "Community-led",
      description: "Local communities help shape every programme we run.",
      icon: "community",
      tone: "coral",
    },
    {
      id: "lasting-impact",
      title: "Lasting impact",
      description: "Sustainable programmes that build resilience and self-reliance.",
      icon: "impact",
      tone: "sun",
    },
  ],

  impact: [
    {
      id: "children",
      label: "Children reached",
      icon: "education",
      value: TODO_CONTENT,
      suffix: "+",
    },
    {
      id: "communities",
      label: "Communities served",
      icon: "community",
      value: TODO_CONTENT,
      suffix: "+",
    },
    { id: "volunteers", label: "Volunteers", icon: "volunteer", value: TODO_CONTENT, suffix: "+" },
    { id: "books", label: "Books delivered", icon: "books", value: TODO_CONTENT, suffix: "+" },
  ],

  about: {
    heading: "Empowering communities.",
    highlight: "Inspiring change.",
    mission:
      "Improving the lives of disadvantaged children, youth and vulnerable communities through sustainable development programmes and humanitarian support, working with local communities and partners to build resilience, self-reliance and sustainable growth.",
    checklist: [
      "Education for every child",
      "Health and nutrition",
      "Skills and enterprise",
      "Clean water and sustainability",
    ],
    mainImage: photo(
      "/images/home/about-main.jpg",
      "girlReadingToClass",
      "Children learning together in a classroom",
    ),
    smallImages: [
      photo("/images/home/about-small-1.jpg", "boysInUniform", "Volunteers with children"),
      photo("/images/home/about-small-2.jpg", "girlInAnkara", "A child holding a book"),
    ],
  },

  programmes: [
    {
      slug: "education",
      title: "Education",
      line: "Books and learning supplies for out-of-school children.",
      href: ROUTES.education,
      icon: "education",
      tone: "sky",
      image: photo("/images/home/programme-education.jpg", "classroomPupils", "A child reading"),
    },
    {
      slug: "health",
      title: "Health",
      line: "Healthy food and care for vulnerable families.",
      href: ROUTES.health,
      icon: "health",
      tone: "coral",
      image: photo("/images/home/programme-health.jpg", "familyMeal", "A family sharing a meal"),
    },
    {
      slug: "skill-development",
      title: "Skill Development",
      line: "Practical skills and enterprise for young people.",
      href: ROUTES.skillDevelopment,
      icon: "skills",
      tone: "sun",
      image: photo(
        "/images/home/programme-skills.jpg",
        "youthCircle",
        "A young person learning a trade",
      ),
    },
    {
      slug: "sustainability",
      title: "Sustainability",
      line: "Clean water and resilience that lasts.",
      href: ROUTES.sustainability,
      icon: "sustainability",
      tone: "mint",
      image: photo(
        "/images/home/programme-sustainability.jpg",
        "waterWalk",
        "Children collecting clean water",
      ),
    },
    {
      slug: "community",
      title: "Community",
      line: "Programmes built with local communities and partners.",
      href: ROUTES.community,
      icon: "community",
      tone: "lavender",
      image: photo(
        "/images/home/programme-community.jpg",
        "villageGathering",
        "Community members gathered together",
      ),
    },
  ],

  booksTeaser: {
    copy: "Tell us your child's name, age and favourite things, add a photo, and we'll write three brand-new adventures starring them. Pick the ones you love and we'll print them as keepsake books.",
    ageBands: ["Ages 1–12", "3 stories to choose from", "Your own dedication"],
  },

  // The causes come from the database (admin → Causes); none until they've loaded.
  causes: [],

  story: {
    heading: "Small steps.",
    highlight: "Big dreams.",
    intro: TODO_CONTENT,
    quote: TODO_CONTENT,
    attribution: TODO_CONTENT,
    // Never a stock face next to a story: empty until a consented photo is chosen in the admin.
    image: photo("/images/home/story-child.jpg", null, "A child from our programmes"),
  },

  involvedImage: photo(
    "/images/home/get-involved.jpg",
    "volunteers",
    "Bellvicks volunteers together",
  ),

  // Placeholders, shown only in development ("content needed") until real posts exist.
  // News comes from the database (admin → News); none until a post is published.
  news: [],

  testimonials: [1, 2, 3].map((n) => ({
    id: `t-${n}`,
    quote: TODO_CONTENT,
    name: TODO_CONTENT,
    role: TODO_CONTENT,
  })),
};
