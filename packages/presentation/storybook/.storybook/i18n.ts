import {
  addPseudoLocales,
  setupI18n,
  syncDocumentLanguage,
} from "@overworld/i18n";
import { uiEn } from "@overworld/ui/i18n";

/**
 * The i18next instance the stories render with: `@overworld/ui`'s English
 * catalog plus the `en-XA` and `en-Arab` pseudo-locales, so the toolbar's
 * locale menu can preview long text and right-to-left layout.
 */
const i18n = setupI18n({
  resources: addPseudoLocales({ en: { ui: uiEn } }),
  defaultNS: "ui",
});

syncDocumentLanguage(i18n);

export default i18n;
