import { afterEach, expect, it } from "@jest/globals";
import type { ConfigContext } from "expo/config";
import appConfig from "../app.config";
import { translations } from "../src/i18n/translations";

const original = { ...process.env };
afterEach(() => {
  process.env = { ...original };
});
const context = { config: { name: "Keeply", slug: "keeply" } } as ConfigContext;

it("gives development and beta different names, IDs and link schemes", () => {
  process.env.APP_VARIANT = "development";
  const dev = appConfig(context);
  process.env.APP_VARIANT = "preview";
  const beta = appConfig(context);
  expect(dev.ios!.bundleIdentifier).not.toBe(beta.ios!.bundleIdentifier);
  expect(dev.android!.package).not.toBe(beta.android!.package);
  expect(dev.scheme).toBe("keeply-dev");
  expect(beta.scheme).toBe("keeply-preview");
});

it("requires explicit production identity and backend configuration", () => {
  process.env.APP_VARIANT = "production";
  delete process.env.KEEPLY_APP_ID;
  expect(() => appConfig(context)).toThrow("Production requires");
  process.env.KEEPLY_APP_ID = "com.example.keeply";
  process.env.EXPO_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "public-test-key";
  expect(appConfig(context).ios!.bundleIdentifier).toBe("com.example.keeply");
  expect(appConfig(context).scheme).toBe("keeply");
});

it("includes the same translation keys in Spanish and English", () => {
  for (const section of Object.keys(translations.en) as Array<
    keyof typeof translations.en
  >) {
    expect(Object.keys(translations.es[section]).sort()).toEqual(
      Object.keys(translations.en[section]).sort(),
    );
  }
});
