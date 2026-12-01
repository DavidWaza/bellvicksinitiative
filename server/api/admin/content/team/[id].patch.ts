/** PATCH /api/admin/content/team/:id — saves one (server/utils/admin-people.ts). */
export default defineEventHandler(peopleRoutes("team").save);
