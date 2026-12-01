/** GET /api/admin/content/testimonials — the whole list (server/utils/admin-people.ts). */
export default defineEventHandler(peopleRoutes("testimonials").list);
