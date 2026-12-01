/** GET /api/admin/content/team — the whole list (server/utils/admin-people.ts). */
export default defineEventHandler(peopleRoutes("team").list);
