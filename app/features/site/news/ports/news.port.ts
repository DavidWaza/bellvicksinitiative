import type { UseQueryReturnType } from "@tanstack/vue-query";
import type { ApiResponse } from "~/shared/api-response";
import type { Post, PostDetail, PostKind } from "../domain/news-types";

export interface NewsServicePort {
  getPosts: (kind: PostKind) => Promise<ApiResponse<Post[]>>;
  /** One published article, or null. */
  getPost: (slug: string) => Promise<ApiResponse<PostDetail | null>>;
}

export interface NewsQueryPort {
  usePostsQuery: (options: {
    kind: () => PostKind;
  }) => UseQueryReturnType<ApiResponse<Post[]>, Error>;
  usePostQuery: (options: {
    slug: () => string;
  }) => UseQueryReturnType<ApiResponse<PostDetail | null>, Error>;
}
