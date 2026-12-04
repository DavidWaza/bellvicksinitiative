import type { ImageSlot } from "~/shared/image";
import { photo } from "~/shared/photos";
import { isReal, TODO_CONTENT, type Content } from "~/shared/todo-content";
import type { IconName } from "~/utils/icons";
import type { Tone } from "~/utils/tones";

/**
 * About-page content. Facts come from the current bellvicksinitiative.org only. Team names and the
 * CAC registration number are TODO_CONTENT — never invent them.
 * (Values and partners are DUPLICATED from the home slice on purpose — keep both in step.)
 */
export const ABOUT = {
  mission:
    "Improving the lives of disadvantaged children, youth and vulnerable communities through sustainable development programmes and humanitarian support, working with local communities and partners to build resilience, self-reliance and sustainable growth.",
  vision:
    "A world where every child and vulnerable person has access to education, opportunity and the resources they need to thrive.",
  story: [
    "Bellvicks Global Aid Initiative (BGAI) has worked with communities across Nigeria since 2014. From our base in Abuja, we support disadvantaged children, youth and vulnerable communities with education, health, skills, clean water and mentorship.",
    "We believe lasting change is built with communities, not for them. That's why we work alongside local communities and partners, and why our programmes aim for resilience and self-reliance rather than dependence.",
  ],
  heroImage: photo("/images/about/hero.jpg", "girlReadingToClass", "Children learning together"),
  storyImage: photo("/images/about/story.jpg", "boyWithPencil", "Children in a classroom"),
};

export const VALUES: { title: string; text: string; icon: IconName; tone: Tone }[] = [
  {
    title: "Transparent",
    text: "We are open about where support goes and what it achieves.",
    icon: "transparent",
    tone: "sky",
  },
  {
    title: "Accountable",
    text: "We answer to the children, families and partners we serve.",
    icon: "accountable",
    tone: "mint",
  },
  {
    title: "Community-led",
    text: "Local communities help shape every programme we run.",
    icon: "community",
    tone: "coral",
  },
  {
    title: "Lasting impact",
    text: "Sustainable programmes that build resilience and self-reliance.",
    icon: "impact",
    tone: "sun",
  },
];

export const PARTNERS: { name: string; logo?: string }[] = [
  { name: "Auto Credit", logo: "/partners/auto-credit" },
  { name: "Ville Infinity Homes", logo: "/partners/ville-infinity-homes" },
  { name: "Alliance Hospital Abuja", logo: "/partners/alliance-hospital" },
  { name: "Birthright Properties", logo: "/partners/birthright-properties" },
];

export interface TeamMember {
  id: string;
  name: Content<string>;
  role: Content<string>;
  /** Their biography as paragraphs (empty when none was entered). */
  bio?: string[];
  /** Their photo from the admin's library, if any. */
  image?: ImageSlot;
}

/** What the About page gets from the admin: the team and the CAC number. */
export interface AboutLive {
  team: TeamMember[];
  /** Corporate Affairs Commission registration number. Shown only once real. */
  registrationNumber: Content<string>;
}

/** Shown only in development ("content needed") until real team members are added. */
export const TEAM_PLACEHOLDERS: TeamMember[] = [1, 2, 3, 4].map((n) => ({
  id: `t${n}`,
  name: TODO_CONTENT,
  role: TODO_CONTENT,
}));

/** hasRealContent for the team section (hidden in production until real names exist). */
export const hasTeam = (team: TeamMember[], showPlaceholders: boolean) =>
  showPlaceholders || team.some((m) => isReal(m.name));
