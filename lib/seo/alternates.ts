import type { Metadata } from "next";
import { LOCALE_HREFLANG, type Locale, routing } from "@/i18n/routing";

/**
 * A page's own canonical address and its three language versions.
 *
 * Every page needs to say this for itself. The locale layout sets a canonical
 * for the landing page, and metadata is inherited: a page that sets a title
 * and nothing else keeps the layout's canonical, which tells a search engine
 * it is a copy of the home page and should not be listed.
 *
 * `path` is the part after the locale, starting with a slash — "/guarantee".
 * Pass a function instead when the path differs by language, as a product's
 * slug does.
 */
export function pageAlternates(
  locale: string,
  path: string | ((locale: Locale) => string),
): NonNullable<Metadata["alternates"]> {
  const at = (l: Locale) => `/${l}${typeof path === "function" ? path(l) : path}`;
  return {
    canonical: at(locale as Locale),
    languages: Object.fromEntries(routing.locales.map((l) => [LOCALE_HREFLANG[l], at(l)])),
  };
}
