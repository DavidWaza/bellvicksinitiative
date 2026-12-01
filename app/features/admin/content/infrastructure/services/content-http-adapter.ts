import type {
  AdminCause,
  AdminHome,
  AdminPost,
  AdminPostPage,
  AdminTeamMember,
  AdminTestimonial,
} from "../../domain/content-types";
import type { ContentServicePort } from "../../ports/content.port";

/** REAL: our server's /api/admin/content/* (as the signed-in staff member). */
export default function useContentHttpAdapter(): ContentServicePort {
  const base = "/api/admin/content";
  const post = (id: string) => `${base}/news/${encodeURIComponent(id)}`;
  return {
    home: () => adminFetch<AdminHome>(`${base}/home`),
    causes: () => adminFetch<{ causes: AdminCause[] }>(`${base}/causes`),
    posts: (ask) =>
      adminFetch<AdminPostPage>(`${base}/news`, {
        query: {
          status: ask.status || undefined,
          kind: ask.kind || undefined,
          page: ask.page,
          pageSize: ask.pageSize,
        },
      }),
    post: (id) => adminFetch<AdminPost>(post(id)),
    people: (kind) =>
      adminFetch<{ items: (AdminTestimonial | AdminTeamMember)[] }>(`${base}/${kind}`),
    change: (c) => {
      switch (c.type) {
        case "home":
          return adminFetch(`${base}/home`, { method: "PATCH", body: c.input });
        case "cause":
          return adminFetch(`${base}/causes/${encodeURIComponent(c.slug)}`, {
            method: "PATCH",
            body: c.input,
          });
        case "createCause":
          return adminFetch(`${base}/causes`, { method: "POST", body: c.input });
        case "deleteCause":
          return adminFetch(`${base}/causes/${encodeURIComponent(c.slug)}`, { method: "DELETE" });
        case "createPost":
          return adminFetch(`${base}/news`, { method: "POST", body: c.input });
        case "updatePost":
          return adminFetch(post(c.id), {
            method: "PATCH",
            body: { post: c.post, status: c.status },
          });
        case "deletePost":
          return adminFetch(post(c.id), { method: "DELETE" });
        case "addPerson":
          return adminFetch(`${base}/${c.kind}`, { method: "POST", body: c.input });
        case "savePerson":
          return adminFetch(`${base}/${c.kind}/${encodeURIComponent(c.id)}`, {
            method: "PATCH",
            body: c.input,
          });
        case "removePerson":
          return adminFetch(`${base}/${c.kind}/${encodeURIComponent(c.id)}`, { method: "DELETE" });
      }
    },
  };
}
