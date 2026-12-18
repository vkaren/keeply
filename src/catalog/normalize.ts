import type { CreateLibraryItemInput } from "../data/types";
import type { CatalogResult, CatalogSearchResponse } from "./types";

export function dedupeCatalogResults(results: CatalogResult[]) {
  const unique = new Map<string, CatalogResult>();
  for (const result of results) {
    const key = `${result.provider}:${result.externalId}`;
    if (!unique.has(key)) {
      unique.set(key, result);
    }
  }
  return Array.from(unique.values());
}

export function catalogResultToLibraryInput(
  result: CatalogResult,
  title = result.title,
): CreateLibraryItemInput {
  return {
    title: title.trim(),
    type: result.mediaType,
    status: "completed",
    initialConsumptionCount: 1,
    tags: result.genres ?? [],
    coverUrl: result.coverUrl ?? null,
    source: {
      provider: result.provider,
      externalId: result.externalId,
      sourceUrl: result.sourceUrl,
    },
  };
}

export function hasPartialCatalogFailure(response: CatalogSearchResponse) {
  return response.providers.some(
    (provider) =>
      provider.status === "error" || provider.status === "rate_limited",
  );
}
