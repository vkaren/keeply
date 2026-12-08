import type { MediaType } from "../data/types";

export const CATALOG_PROVIDERS = [
  "open_library",
  "tmdb",
  "rawg",
  "jikan",
] as const;

export type CatalogProvider = (typeof CATALOG_PROVIDERS)[number];

export type CatalogSearchRequest = {
  query: string;
  types: MediaType[];
  page: number;
  pageSize: number;
  language?: string;
};

export type CatalogResult = {
  provider: CatalogProvider;
  externalId: string;
  mediaType: MediaType;
  title: string;
  subtitle?: string;
  description?: string;
  releaseDate?: string;
  authors?: string[];
  genres?: string[];
  coverUrl?: string;
  sourceUrl: string;
  attribution: string;
};

export type CatalogProviderStatus = {
  provider: CatalogProvider;
  status: "ok" | "empty" | "rate_limited" | "error";
  retryAfterSeconds?: number;
  message?: string;
};

export type CatalogSearchResponse = {
  results: CatalogResult[];
  providers: CatalogProviderStatus[];
  page: number;
  hasMore: boolean;
};

export function isCatalogSearchResponse(
  value: unknown,
): value is CatalogSearchResponse {
  if (!value || typeof value !== "object") {
    return false;
  }

  const response = value as Partial<CatalogSearchResponse>;
  return (
    Array.isArray(response.results) &&
    Array.isArray(response.providers) &&
    typeof response.page === "number" &&
    typeof response.hasMore === "boolean"
  );
}
