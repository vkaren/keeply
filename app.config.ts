import type { ConfigContext, ExpoConfig } from "expo/config";

export default function appConfig({ config }: ConfigContext): ExpoConfig {
  const environment = process.env;
  const variant = process.env.APP_VARIANT ?? "development";
  if (!["development", "preview", "production"].includes(variant)) {
    throw new Error("APP_VARIANT must be development, preview or production.");
  }
  const production = variant === "production";
  const appId = process.env.KEEPLY_APP_ID ?? "com.keeply.app";
  if (
    production &&
    (!environment.KEEPLY_APP_ID ||
      !environment.EXPO_PUBLIC_SUPABASE_URL ||
      !(
        environment.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        environment.EXPO_PUBLIC_SUPABASE_ANON_KEY
      ))
  ) {
    throw new Error(
      "Production requires KEEPLY_APP_ID and public Supabase configuration.",
    );
  }
  const suffix = production ? "" : `.${variant}`;
  return {
    ...config,
    name: production
      ? "Keeply"
      : `Keeply ${variant === "preview" ? "Beta" : "Dev"}`,
    slug: "keeply",
    scheme: production
      ? "keeply"
      : `keeply-${variant === "preview" ? "preview" : "dev"}`,
    icon: "./assets/icon.png",
    ios: { ...config.ios, bundleIdentifier: `${appId}${suffix}` },
    android: {
      ...config.android,
      package: `${appId}${suffix}`,
      adaptiveIcon: {
        foregroundImage: "./assets/mark.png",
        backgroundColor: "#F8F3E7",
      },
    },
    plugins: [
      ...(config.plugins ?? []).filter(
        (plugin) =>
          (Array.isArray(plugin) ? plugin[0] : plugin) !== "expo-splash-screen",
      ),
      [
        "expo-splash-screen",
        {
          backgroundColor: "#F8F3E7",
          image: "./assets/mark.png",
          imageWidth: 200,
        },
      ],
    ],
    extra: {
      ...config.extra,
      appVariant: variant,
      ...(process.env.EAS_PROJECT_ID
        ? { eas: { projectId: process.env.EAS_PROJECT_ID } }
        : {}),
    },
  };
}
