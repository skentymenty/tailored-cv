import en, { type Dict } from "./en";
import el from "./el";
import { de, es, fr, it, nl, pl, pt } from "./others";

export const LOCALES = ["en", "es", "fr", "de", "it", "pt", "nl", "pl", "el"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  it: "Italiano",
  pt: "Português",
  nl: "Nederlands",
  pl: "Polski",
  el: "Ελληνικά",
};

const dicts: Record<Locale, Partial<Dict>> = { en, es, fr, de, it, pt, nl, pl, el };

export type TKey = keyof Dict;

export function isLocale(x: unknown): x is Locale {
  return typeof x === "string" && (LOCALES as readonly string[]).includes(x);
}

export function translate(locale: string, key: TKey, vars?: Record<string, string | number>): string {
  const d = dicts[isLocale(locale) ? locale : "en"];
  let s = d[key] ?? en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

export function pickLocale(acceptLanguage?: string | null): Locale {
  for (const part of (acceptLanguage ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return "en";
}
