import {
  addPseudoLocales,
  installPseudoFormats,
  setupI18n,
  syncDocumentLanguage,
  syncDocumentTitle,
} from "@overworld/i18n";
import { mapsEn } from "@overworld/maps/i18n";
import { uiEn } from "@overworld/ui/i18n";
import en from "./locales/en";

/**
 * The catalogs for every language the app ships, by BCP 47 language tag: the
 * app's own text in `translation`, and the shared packages' text in `ui` and
 * `maps`. To add a language, add its catalogs here.
 */
export const resources = {
  en: { translation: en, ui: uiEn, maps: mapsEn },
};

/**
 * Whether this build has the `en-XA` and `en-Arab` pseudo-locales: every
 * development, test and `--mode e2e` build, and no production build.
 */
const pseudo = import.meta.env.MODE !== "production";

// Format dates and numbers in the pseudo-locales unlike US English, before
// anything formats a value, so a hard-coded en-US format stands out.
if (pseudo) installPseudoFormats();

/**
 * The app's i18next instance. It picks the language from `?lng=`, then the
 * language the reader picked, then the browser's, and keeps `<html lang>`,
 * `dir` and the page title in step with it. Development, test and
 * `--mode e2e` builds also load the `en-XA` and `en-Arab` pseudo-locales;
 * production builds leave them out.
 */
const i18n = setupI18n({
  resources: pseudo ? addPseudoLocales(resources) : resources,
});

syncDocumentLanguage(i18n);
syncDocumentTitle(i18n, "app.documentTitle");

export default i18n;
