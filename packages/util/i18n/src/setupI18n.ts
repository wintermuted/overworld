import i18next, { type i18n, type Resource } from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import { LANGUAGE_STORAGE_KEY } from "./languageChoice";

/** The language the apps are written in, which supplies any message a catalog is missing. */
export const SOURCE_LANGUAGE = "en";

/** What {@link setupI18n} needs to start translating. */
export interface I18nSetup {
  /**
   * The catalogs by language code, each holding its namespaces. The language
   * codes become the languages the app supports, and the
   * {@link SOURCE_LANGUAGE} catalog is required.
   */
  resources: Resource;
  /** The namespace `t` reads when none is given. Defaults to `translation`. */
  defaultNS?: string;
}

/**
 * Starts i18next with the shared wintermuted settings and returns it.
 *
 * Picks the language from the `?lng=` query parameter, then the language the
 * reader picked, then the browser's languages, and falls back to
 * {@link SOURCE_LANGUAGE}. The detector never saves what it detects; only
 * {@link chooseLanguage} saves a language. The catalogs are given inline, so
 * the instance is ready to translate when this returns.
 *
 * @param setup - The catalogs and default namespace.
 * @param instance - The i18next instance to start. Defaults to the global one
 *   that `useTranslation` reads.
 * @returns The started instance.
 */
export function setupI18n(setup: I18nSetup, instance: i18n = i18next): i18n {
  const { resources, defaultNS = "translation" } = setup;
  void instance
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources,
      defaultNS,
      fallbackLng: SOURCE_LANGUAGE,
      supportedLngs: Object.keys(resources),
      detection: {
        order: ["querystring", "localStorage", "navigator"],
        lookupQuerystring: "lng",
        lookupLocalStorage: LANGUAGE_STORAGE_KEY,
        // Only chooseLanguage saves a language, so a ?lng= link never sticks.
        caches: [],
      },
      // React already escapes the text it renders.
      interpolation: { escapeValue: false },
      initAsync: false,
    });
  return instance;
}
