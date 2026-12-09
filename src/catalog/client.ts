import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { FunctionsHttpError } from "@supabase/supabase-js";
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

async function getFunctionErrorMessage(error: unknown) {
  if (error instanceof FunctionsHttpError) {
    try {
      const body = (await error.context.json()) as {
        error?: string;
        providers?: Array<{ message?: string }>;
      };
      const providerMessage = body.providers
        ?.map((provider) => provider.message)
        .find((message): message is string => Boolean(message));
      return body.error ?? providerMessage ?? error.message;
    } catch {
      return error.message;
    }
  }

  return error instanceof Error ? error.message : "Catalog search failed.";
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
    throw new CatalogClientError(
      "request_failed",
      await getFunctionErrorMessage(error),
    );
  }

  if (!isCatalogSearchResponse(data)) {
    throw new CatalogClientError(
      "invalid_response",
      "The catalog returned an invalid response.",
    );
  }

  return data;
}
