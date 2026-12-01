/** POST /api/admin/content/testimonials — adds one (server/utils/admin-people.ts). */
export default defineEventHandler(peopleRoutes("testimonials").add);
