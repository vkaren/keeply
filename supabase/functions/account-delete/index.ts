declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Promise<Response>): void;
};

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*",
  "Content-Type": "application/json",
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function getPublishableKey() {
  const publishableKeys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (publishableKeys) {
    try {
      const keys = JSON.parse(publishableKeys) as Record<string, string>;
      const defaultKey = keys.default;
      if (defaultKey) {
        return defaultKey;
      }
    } catch {
      return undefined;
    }
  }

  return Deno.env.get("SUPABASE_ANON_KEY");
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return response({ ok: true });
  }
  if (request.method !== "POST") {
    return response({ error: "Method not allowed." }, 405);
  }

  const authorization = request.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const publishableKey = getPublishableKey();
  if (!authorization || !url || !publishableKey) {
    return response({ error: "Account deletion is not configured." }, 503);
  }

  const deletionResponse = await fetch(
    `${url}/rest/v1/rpc/delete_current_account`,
    {
      method: "POST",
      headers: {
        apikey: publishableKey,
        Authorization: authorization,
        "Content-Type": "application/json",
      },
      body: "{}",
    },
  );
  if (!deletionResponse.ok) {
    return response({ error: "The account could not be deleted." }, 500);
  }

  return response({ ok: true });
});
