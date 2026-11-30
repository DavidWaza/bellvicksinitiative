import type { ApiResponse } from "~/shared/api-response";

/**
 * Every admin call goes through here. The session lives in httpOnly cookies (sent automatically,
 * same origin). A 401 means "not signed in": go to the login page and come back afterwards. A
 * 403 or `status: false` becomes an Error with a readable message, so callers just `catch`.
 */
export async function adminFetch<T>(
  url: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    /** JSON, or FormData for file uploads. */
    body?: object | FormData;
    query?: Record<string, unknown>;
    /** Uploads take longer. */
    timeout?: number;
  } = {},
): Promise<T> {
  try {
    const res = await $fetch<ApiResponse<T>>(url, {
      method: options.method ?? "GET",
      body: options.body,
      query: options.query,
      credentials: "same-origin",
      timeout: options.timeout ?? 30_000,
    });
    if (!res?.status) throw new Error(res?.message || "Something went wrong. Please try again.");
    return res.data;
  } catch (e) {
    const status =
      (e as { statusCode?: number; response?: { status?: number } })?.statusCode ??
      (e as { response?: { status?: number } })?.response?.status;
    if (status === 401 && import.meta.client) {
      const here = window.location.pathname + window.location.search;
      await navigateTo({ path: "/admin/login", query: { next: here } });
    }
    const message =
      (e as { data?: { message?: string } })?.data?.message ??
      (e instanceof Error ? e.message : "") ??
      "";
    throw new Error(message || "Something went wrong. Please try again.");
  }
}
