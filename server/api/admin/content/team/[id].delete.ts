/** DELETE /api/admin/content/team/:id — removes one (server/utils/admin-people.ts). */
export default defineEventHandler(peopleRoutes("team").remove);
