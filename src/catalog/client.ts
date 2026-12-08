import { isSupabaseConfigured, supabase } from "../lib/supabase";
import {
  isCatalogSearchResponse,
  type CatalogSearchRequest,
  type CatalogSearchResponse,
} from "./types";

export class CatalogClientError extends Error {
  readonly code: "not_configured" | "request_failed" | "invalid_response";
  readonly retryable: boolean;

  constructor(
    code: CatalogClientError["code"],
    message: string,
    retryable = true,
  ) {
    super(message);
    this.name = "CatalogClientError";
    this.code = code;
    this.retryable = retryable;
  }
}

export async function searchCatalog(
  request: CatalogSearchRequest,
): Promise<CatalogSearchResponse> {
  if (!isSupabaseConfigured || !supabase) {
    throw new CatalogClientError(
      "not_configured",
      "Configure Supabase to search the catalogs.",
      false,
    );
  }

  const { data, error } = await supabase.functions.invoke("catalog-search", {
    body: request,
  });

  if (error) {
    throw new CatalogClientError("request_failed", error.message);
  }

  if (!isCatalogSearchResponse(data)) {
    throw new CatalogClientError(
      "invalid_response",
      "The catalog returned an invalid response.",
    );
  }

  return data;
}
