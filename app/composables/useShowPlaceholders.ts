/**
 * Whether to show "content needed" placeholders (and the sections that would only hold them).
 * Only in development, and only when NUXT_PUBLIC_SHOW_PLACEHOLDERS=1 (nuxt.config.ts): by default a
 * local copy looks exactly like the live site, where a section with no real content isn't shown.
 * The same value on the server and in the browser, so hydration always agrees.
 */
export function useShowPlaceholders(): boolean {
  return import.meta.dev && Boolean(useRuntimeConfig().public.showPlaceholders);
}
