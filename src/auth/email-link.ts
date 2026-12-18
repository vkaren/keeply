export type EmailLinkMode = "signup" | "recovery";

const emailKeys = [
  "type",
  "access_token",
  "refresh_token",
  "error",
  "error_code",
  "error_description",
];

export function readEmailLink(url: string) {
  const parsed = new URL(url);
  const fragment = new URLSearchParams(parsed.hash.slice(1));
  const params = new URLSearchParams();
  for (const key of emailKeys) {
    const value = fragment.get(key) ?? parsed.searchParams.get(key);
    if (value !== null) {
      params.set(key, value);
    }
  }
  return params;
}

export function getLegacyEmailLinkRedirect(url: string) {
  if (new URL(url).pathname !== "/") {
    return null;
  }
  const params = readEmailLink(url);
  if (!params.has("access_token") && !params.has("error_code")) {
    return null;
  }
  const path =
    params.get("type") === "recovery"
      ? "/auth/reset-password"
      : "/auth/confirm";
  return `${path}#${params.toString()}`;
}
