import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

import { translations, type Locale, type TranslationKey } from "./translations";

type TranslationParams = Record<string, string | number>;

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey, params?: TranslationParams) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

function detectDeviceLocale(): Locale {
  const deviceLocale = Intl.DateTimeFormat()
    .resolvedOptions()
    .locale.toLowerCase();
  return deviceLocale.startsWith("es") ? "es" : "en";
}

function getTranslation(locale: Locale, key: TranslationKey): string {
  const [section, name] = key.split(".") as [
    keyof typeof translations.en,
    string,
  ];
  const selectedSection = translations[locale][section] as Record<
    string,
    string
  >;
  const fallbackSection = translations.en[section] as Record<string, string>;
  return selectedSection[name] ?? fallbackSection[name] ?? key;
}

function interpolate(value: string, params?: TranslationParams): string {
  if (!params) return value;

  return value.replace(/{{(.*?)}}/g, (_, key: string) =>
    String(params[key.trim()] ?? ""),
  );
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(detectDeviceLocale);

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams) =>
      interpolate(getTranslation(locale, key), params),
    [locale],
  );

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useTranslation() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useTranslation must be used inside I18nProvider");
  }
  return context;
}

export { translations };
export type { Locale, TranslationKey } from "./translations";
