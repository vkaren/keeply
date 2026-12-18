import { describe, expect, it } from "@jest/globals";

import {
  catalogResultToLibraryInput,
  dedupeCatalogResults,
  hasPartialCatalogFailure,
  isCatalogSearchResponse,
  type CatalogResult,
} from "../src/catalog";

const result: CatalogResult = {
  provider: "tmdb",
  externalId: "550",
  mediaType: "movie",
  title: "Fight Club",
  genres: ["Drama"],
  coverUrl: "https://image.tmdb.org/t/p/w500/poster.jpg",
  sourceUrl: "https://www.themoviedb.org/movie/550",
  attribution: "TMDB data",
};

describe("catalog contracts", () => {
  it("accepts a normalized provider response", () => {
    expect(
      isCatalogSearchResponse({
        results: [result],
        providers: [{ provider: "tmdb", status: "ok" }],
        page: 1,
        hasMore: false,
      }),
    ).toBe(true);
  });

  it("rejects malformed provider responses", () => {
    expect(isCatalogSearchResponse({ results: [], page: 1 })).toBe(false);
  });

  it("deduplicates only by provider and external identifier", () => {
    const duplicate = { ...result, title: "Different label" };
    const otherProvider = { ...result, provider: "open_library" as const };

    expect(dedupeCatalogResults([result, duplicate, otherProvider])).toEqual([
      result,
      otherProvider,
    ]);
  });

  it("defaults a catalog import to completed with one consumption", () => {
    expect(catalogResultToLibraryInput(result, "Edited title")).toEqual({
      title: "Edited title",
      type: "movie",
      status: "completed",
      initialConsumptionCount: 1,
      tags: ["Drama"],
      coverUrl: result.coverUrl,
      source: {
        provider: "tmdb",
        externalId: "550",
        sourceUrl: result.sourceUrl,
      },
    });
  });

  it("detects a partial provider failure", () => {
    expect(
      hasPartialCatalogFailure({
        results: [result],
        providers: [
          { provider: "tmdb", status: "ok" },
          { provider: "jikan", status: "rate_limited" },
        ],
        page: 1,
        hasMore: false,
      }),
    ).toBe(true);
  });
});
