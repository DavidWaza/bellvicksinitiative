import type { MediaPage } from "../../domain/media-form";
import type { MediaServicePort } from "../../ports/media.port";

/** REAL: our server's /api/admin/media (as the signed-in staff member). */
export default function useMediaHttpAdapter(): MediaServicePort {
  const url = (id: string) => `/api/admin/media/${encodeURIComponent(id)}`;
  return {
    list: (ask) =>
      adminFetch<MediaPage>("/api/admin/media", {
        query: { page: ask.page, pageSize: ask.pageSize, q: ask.q || undefined },
      }),
    change: (c) => {
      if (c.type === "add") {
        const form = new FormData();
        form.append("photo", c.photo, "photo.jpg");
        form.append("alt", c.input.alt);
        form.append("showsChild", String(c.input.showsChild));
        form.append("consent", c.input.consent);
        form.append("credit", c.input.credit);
        return adminFetch("/api/admin/media", { method: "POST", body: form, timeout: 60_000 });
      }
      if (c.type === "save") return adminFetch(url(c.id), { method: "PATCH", body: c.input });
      return adminFetch(url(c.id), { method: "DELETE" });
    },
  };
}
