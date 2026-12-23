import {
  addPseudoLocales,
  installPseudoFormats,
  setupI18n,
  syncDocumentLanguage,
} from "@overworld/i18n";
import { uiEn } from "@overworld/ui/i18n";

// Format dates and numbers in the pseudo-locales unlike US English, so a
// story that hard-codes an en-US format stands out in the locale menu.
installPseudoFormats();

/**
 * The i18next instance the stories render with: `@overworld/ui`'s English
 * catalog plus the `en-XA` and `en-Arab` pseudo-locales, so the toolbar's
 * locale menu can preview long text, right-to-left layout and formats that
 * don't follow the active language.
 */
const i18n = setupI18n({
  resources: addPseudoLocales({ en: { ui: uiEn } }),
  defaultNS: "ui",
});

syncDocumentLanguage(i18n);

export default i18n;
