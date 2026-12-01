/** DELETE /api/admin/content/testimonials/:id — removes one (server/utils/admin-people.ts). */
export default defineEventHandler(peopleRoutes("testimonials").remove);
