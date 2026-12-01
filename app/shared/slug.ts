/**
 * A web address part from a name: "Give Hope T-shirt" → "give-hope-tshirt". Used by the admin
 * for product and post addresses. Accents are dropped (é → e).
 */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}
