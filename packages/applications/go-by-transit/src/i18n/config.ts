import {
  addPseudoLocales,
  setupI18n,
  syncDocumentLanguage,
  syncDocumentTitle,
} from "@overworld/i18n";
import en from "./locales/en";

/**
 * The catalogs for every language the app ships, by BCP 47 language tag. To
 * add a language, add its catalog here.
 */
export const resources = {
  en: { translation: en },
};

/**
 * The app's i18next instance. It picks the language from `?lng=`, then the
 * language the reader picked, then the browser's, and keeps `<html lang>`,
 * `dir` and the page title in step with it. Development, test and
 * `--mode e2e` builds also load the `en-XA` and `en-Arab` pseudo-locales;
 * production builds leave them out.
 */
const i18n = setupI18n({
  resources:
    import.meta.env.MODE === "production"
      ? resources
      : addPseudoLocales(resources),
});

syncDocumentLanguage(i18n);
syncDocumentTitle(i18n, "app.documentTitle");

export default i18n;
