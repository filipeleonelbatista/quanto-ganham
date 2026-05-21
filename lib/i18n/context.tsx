"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import type { Locale, TranslationKey } from "./types";
import { translations } from "./translations";

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey, params?: Record<string, string>) => string;
}

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({
  children,
  initialLocale = "pt-BR",
}: {
  children: ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocale] = useState<Locale>(initialLocale);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string>): string => {
      const value = translations[locale]?.[key];
      if (value === undefined) {
        console.warn(`Missing translation key "${key}" for locale "${locale}"`);
        return key;
      }
      if (!params) return value;
      return value.replace(/\{(\w+)\}/g, (_, k: string) => params[k] ?? `{${k}}`);
    },
    [locale]
  );

  useEffect(() => {
    document.documentElement.lang = locale === "pt-BR" ? "pt-BR" : locale;
    const title = translations[locale]?.["seo.documentTitle"];
    if (title) {
      document.title = title;
    }
  }, [locale]);

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextType {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return ctx;
}
