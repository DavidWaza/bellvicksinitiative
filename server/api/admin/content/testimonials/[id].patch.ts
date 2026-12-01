/** PATCH /api/admin/content/testimonials/:id — saves one (server/utils/admin-people.ts). */
export default defineEventHandler(peopleRoutes("testimonials").save);
