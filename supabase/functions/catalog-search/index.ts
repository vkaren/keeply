import type {
  CatalogProvider,
  CatalogProviderStatus,
  CatalogResult,
  CatalogSearchRequest,
  CatalogSearchResponse,
} from "../../../src/catalog/types.ts";
import type { MediaType } from "../../../src/data/types.ts";

declare const Deno: {
  env: {
    get(name: string): string | undefined;
  };
  serve(handler: (request: Request) => Promise<Response>): void;
};

const PAGE_SIZE = 20;
const REQUEST_TIMEOUT_MS = 8_000;
const ALL_TYPES: MediaType[] = ["book", "movie", "series", "game", "anime"];
const CATALOG_URLS = {
  jikanAnimeSearch: "https://api.jikan.moe/v4/anime",
  myAnimeListAnime: "https://myanimelist.net/anime",
  openLibraryCovers: "https://covers.openlibrary.org/b/id",
  openLibrarySearch: "https://openlibrary.org/search.json",
  openLibrarySource: "https://openlibrary.org",
  rawgGames: "https://api.rawg.io/api/games",
  rawgSource: "https://rawg.io/games",
  tmdbApi: "https://api.themoviedb.org/3",
  tmdbImages: "https://image.tmdb.org/t/p/w500",
  tmdbSource: "https://www.themoviedb.org",
} as const;

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*",
  "Content-Type": "application/json",
};

class ProviderFailure extends Error {
  readonly status: number;
  readonly retryAfterSeconds?: number;

  constructor(status: number, message: string, retryAfterSeconds?: number) {
    super(message);
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

type ProviderPage = {
  results: CatalogResult[];
  hasMore: boolean;
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    headers: corsHeaders,
    status,
  });
}

function parseRetryAfter(value: string | null) {
  if (!value) {
    return undefined;
  }

  const seconds = Number(value);
  if (Number.isFinite(seconds)) {
    return Math.max(1, Math.ceil(seconds));
  }

  const timestamp = Date.parse(value);
  if (!Number.isNaN(timestamp)) {
    return Math.max(1, Math.ceil((timestamp - Date.now()) / 1_000));
  }

  return undefined;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new ProviderFailure(
        response.status,
        `Provider returned HTTP ${response.status}.`,
        parseRetryAfter(response.headers.get("Retry-After")),
      );
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ProviderFailure) {
      throw error;
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ProviderFailure(408, "Provider request timed out.");
    }

    throw new ProviderFailure(502, "Provider request failed.");
  } finally {
    clearTimeout(timeout);
  }
}

function getTypes(request: CatalogSearchRequest) {
  return request.types.length ? request.types : ALL_TYPES;
}

function getProviders(types: MediaType[]) {
  const providers = new Set<CatalogProvider>();
  if (types.includes("book")) {
    providers.add("open_library");
  }
  if (types.includes("movie") || types.includes("series")) {
    providers.add("tmdb");
  }
  if (types.includes("game")) {
    providers.add("rawg");
  }
  if (types.includes("anime")) {
    providers.add("jikan");
  }
  return Array.from(providers);
}

function coverUrl(id: number | undefined) {
  return id ? `${CATALOG_URLS.openLibraryCovers}/${id}-M.jpg` : undefined;
}

async function searchOpenLibrary(
  request: CatalogSearchRequest,
): Promise<ProviderPage> {
  const params = new URLSearchParams({
    fields: "key,title,author_name,first_publish_year,cover_i,subject",
    limit: String(request.pageSize),
    offset: String((request.page - 1) * request.pageSize),
    q: request.query,
  });
  const response = await fetchJson<{
    docs?: Array<{
      key?: string;
      title?: string;
      author_name?: string[];
      first_publish_year?: number;
      cover_i?: number;
      subject?: string[];
    }>;
    numFound?: number;
  }>(`${CATALOG_URLS.openLibrarySearch}?${params.toString()}`);

  const results = (response.docs ?? [])
    .filter((entry) => entry.key && entry.title)
    .map((entry) => {
      const externalId = entry.key!.replace(/^\//, "");
      return {
        provider: "open_library" as const,
        externalId,
        mediaType: "book" as const,
        title: entry.title!,
        subtitle: entry.author_name?.join(", "),
        authors: entry.author_name,
        genres: entry.subject?.slice(0, 5),
        releaseDate: entry.first_publish_year?.toString(),
        coverUrl: coverUrl(entry.cover_i),
        sourceUrl: `${CATALOG_URLS.openLibrarySource}${entry.key}`,
        attribution: "Open Library data",
      } satisfies CatalogResult;
    });

  return {
    results,
    hasMore:
      (request.page - 1) * request.pageSize + results.length <
      (response.numFound ?? 0),
  };
}

type TmdbEntry = {
  id?: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
};

async function searchTmdbType(
  request: CatalogSearchRequest,
  type: "movie" | "series",
): Promise<{ results: CatalogResult[]; hasMore: boolean }> {
  const token = Deno.env.get("TMDB_READ_ACCESS_TOKEN");
  if (!token) {
    throw new ProviderFailure(503, "TMDB is not configured.");
  }

  const endpoint = type === "movie" ? "movie" : "tv";
  const params = new URLSearchParams({
    include_adult: "false",
    language: request.language ?? "en-US",
    page: String(request.page),
    query: request.query,
  });
  const response = await fetchJson<{
    page?: number;
    total_pages?: number;
    results?: TmdbEntry[];
  }>(`${CATALOG_URLS.tmdbApi}/search/${endpoint}?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  const results = (response.results ?? [])
    .filter((entry) => entry.id && (entry.title || entry.name))
    .map((entry) => {
      const name = entry.title ?? entry.name!;
      const externalId = String(entry.id);
      return {
        provider: "tmdb" as const,
        externalId,
        mediaType: type,
        title: name,
        subtitle: entry.original_title ?? entry.original_name,
        description: entry.overview,
        releaseDate: entry.release_date ?? entry.first_air_date,
        coverUrl: entry.poster_path
          ? `${CATALOG_URLS.tmdbImages}${entry.poster_path}`
          : undefined,
        sourceUrl: `${CATALOG_URLS.tmdbSource}/${endpoint}/${externalId}`,
        attribution: "TMDB data",
      } satisfies CatalogResult;
    });

  return {
    results,
    hasMore:
      (response.page ?? request.page) < (response.total_pages ?? request.page),
  };
}

async function searchTmdb(
  request: CatalogSearchRequest,
): Promise<ProviderPage> {
  const types = getTypes(request);
  const pages = await Promise.all(
    (["movie", "series"] as const)
      .filter((type) => types.includes(type))
      .map((type) => searchTmdbType(request, type)),
  );
  return {
    results: pages.flatMap((page) => page.results),
    hasMore: pages.some((page) => page.hasMore),
  };
}

async function searchRawg(
  request: CatalogSearchRequest,
): Promise<ProviderPage> {
  const key = Deno.env.get("RAWG_API_KEY");
  if (!key) {
    throw new ProviderFailure(503, "RAWG is not configured.");
  }

  const params = new URLSearchParams({
    key,
    page: String(request.page),
    page_size: String(request.pageSize),
    search: request.query,
  });
  const response = await fetchJson<{
    count?: number;
    next?: string | null;
    results?: Array<{
      id?: number;
      name?: string;
      slug?: string;
      released?: string;
      background_image?: string | null;
      description_raw?: string;
      genres?: Array<{ name?: string }>;
    }>;
  }>(`${CATALOG_URLS.rawgGames}?${params.toString()}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Keeply/0.1 catalog search",
    },
  });

  const results = (response.results ?? [])
    .filter((entry) => entry.id && entry.name)
    .map((entry) => {
      const externalId = String(entry.id);
      return {
        provider: "rawg" as const,
        externalId,
        mediaType: "game" as const,
        title: entry.name!,
        description: entry.description_raw,
        releaseDate: entry.released,
        genres: entry.genres
          ?.map((genre) => genre.name)
          .filter((name): name is string => Boolean(name)),
        coverUrl: entry.background_image ?? undefined,
        sourceUrl: `${CATALOG_URLS.rawgSource}/${entry.slug ?? externalId}`,
        attribution: "RAWG data",
      } satisfies CatalogResult;
    });

  return {
    results,
    hasMore: Boolean(response.next),
  };
}

async function searchJikan(
  request: CatalogSearchRequest,
): Promise<ProviderPage> {
  const params = new URLSearchParams({
    limit: String(request.pageSize),
    page: String(request.page),
    q: request.query,
  });
  const response = await fetchJson<{
    pagination?: { has_next_page?: boolean };
    data?: Array<{
      mal_id?: number;
      title?: string;
      title_english?: string | null;
      synopsis?: string | null;
      aired?: { from?: string | null };
      images?: { jpg?: { image_url?: string | null } };
    }>;
  }>(`${CATALOG_URLS.jikanAnimeSearch}?${params.toString()}`);

  const results = (response.data ?? [])
    .filter((entry) => entry.mal_id && entry.title)
    .map((entry) => {
      const externalId = String(entry.mal_id);
      return {
        provider: "jikan" as const,
        externalId,
        mediaType: "anime" as const,
        title: entry.title!,
        subtitle: entry.title_english ?? undefined,
        description: entry.synopsis ?? undefined,
        releaseDate: entry.aired?.from?.slice(0, 10),
        coverUrl: entry.images?.jpg?.image_url ?? undefined,
        sourceUrl: `${CATALOG_URLS.myAnimeListAnime}/${externalId}`,
        attribution:
          "Jikan data; MyAnimeList is not affiliated with this product",
      } satisfies CatalogResult;
    });

  return {
    results,
    hasMore: Boolean(response.pagination?.has_next_page),
  };
}

async function searchProvider(
  provider: CatalogProvider,
  request: CatalogSearchRequest,
): Promise<ProviderPage> {
  if (provider === "open_library") {
    return searchOpenLibrary(request);
  }
  if (provider === "tmdb") {
    return searchTmdb(request);
  }
  if (provider === "rawg") {
    return searchRawg(request);
  }
  return searchJikan(request);
}

function normalizeRequest(value: unknown): CatalogSearchRequest {
  if (!value || typeof value !== "object") {
    throw new Error("The request body is invalid.");
  }

  const request = value as Partial<CatalogSearchRequest>;
  const query = typeof request.query === "string" ? request.query.trim() : "";
  const page = Number(request.page ?? 1);
  const pageSize = Number(request.pageSize ?? PAGE_SIZE);
  const types = Array.isArray(request.types)
    ? request.types.filter((type): type is MediaType =>
        ALL_TYPES.includes(type as MediaType),
      )
    : ALL_TYPES;

  if (query.length < 2 || query.length > 100) {
    throw new Error(
      "The search query must be between 2 and 100 characters long.",
    );
  }
  if (!Number.isInteger(page) || page < 1) {
    throw new Error("The page is invalid.");
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > PAGE_SIZE) {
    throw new Error("The page size is invalid.");
  }

  return {
    query,
    types,
    page,
    pageSize,
    language:
      typeof request.language === "string" ? request.language : undefined,
  };
}

async function handleRequest(request: Request) {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  let normalized: CatalogSearchRequest;
  try {
    normalized = normalizeRequest(await request.json());
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid request.";
    return jsonResponse({ error: message }, 400);
  }

  const providers = getProviders(getTypes(normalized));
  const settled = await Promise.all(
    providers.map(async (provider) => {
      try {
        const page = await searchProvider(provider, normalized);
        const status: CatalogProviderStatus = {
          provider,
          status: page.results.length ? "ok" : "empty",
        };
        return { page, status };
      } catch (error) {
        const failure =
          error instanceof ProviderFailure
            ? error
            : new ProviderFailure(502, "Provider request failed.");
        const status: CatalogProviderStatus = {
          provider,
          status: failure.status === 429 ? "rate_limited" : "error",
          message: failure.message,
          retryAfterSeconds: failure.retryAfterSeconds,
        };
        return { page: null, status };
      }
    }),
  );

  const uniqueResults = new Map<string, CatalogResult>();
  for (const result of settled.flatMap((entry) => entry.page?.results ?? [])) {
    const key = `${result.provider}:${result.externalId}`;
    if (!uniqueResults.has(key)) {
      uniqueResults.set(key, result);
    }
  }
  const results = Array.from(uniqueResults.values());
  const statuses = settled.map((entry) => entry.status);
  const hasResults = results.length > 0;
  const hasSuccessfulProvider = statuses.some(
    (status) => status.status === "ok" || status.status === "empty",
  );
  if (!hasResults && !hasSuccessfulProvider) {
    return jsonResponse(
      { results, providers: statuses, page: normalized.page, hasMore: false },
      502,
    );
  }

  const response: CatalogSearchResponse = {
    results,
    providers: statuses,
    page: normalized.page,
    hasMore: settled.some((entry) => entry.page?.hasMore ?? false),
  };
  return jsonResponse(response);
}

Deno.serve(handleRequest);
