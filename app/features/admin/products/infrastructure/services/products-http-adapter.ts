import type { AdminProduct, ProductPage } from "../../domain/product-types";
import type { ProductChangeResult, ProductsServicePort } from "../../ports/products.port";

/** REAL: our server's /api/admin/products (as the signed-in staff member). */
export default function useProductsHttpAdapter(): ProductsServicePort {
  const url = (id: string) => `/api/admin/products/${encodeURIComponent(id)}`;
  return {
    list: (f) =>
      adminFetch<ProductPage>("/api/admin/products", {
        query: {
          status: f.status || undefined,
          q: f.q || undefined,
          page: f.page,
          pageSize: f.pageSize,
        },
      }),
    get: (id) => adminFetch<AdminProduct>(url(id)),
    change: (c): Promise<ProductChangeResult> => {
      switch (c.type) {
        case "create":
          return adminFetch("/api/admin/products", { method: "POST", body: c.input });
        case "update":
          return adminFetch(url(c.id), {
            method: "PATCH",
            body: { product: c.product, status: c.status },
          });
        case "delete":
          return adminFetch(url(c.id), { method: "DELETE" });
        case "addPhoto": {
          const form = new FormData();
          form.append("photo", c.photo, "photo.jpg");
          form.append("alt", c.alt);
          return adminFetch(`${url(c.id)}/images`, { method: "POST", body: form, timeout: 60_000 });
        }
        case "arrangePhotos":
          return adminFetch(`${url(c.id)}/images`, {
            method: "PATCH",
            body: { order: c.order, alts: c.alts },
          });
        case "removePhoto":
          return adminFetch(`${url(c.id)}/images/${encodeURIComponent(c.imageId)}`, {
            method: "DELETE",
          });
      }
    },
  };
}
