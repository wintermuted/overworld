import type { i18n } from "i18next";

/**
 * Keeps the root element's `lang` and `dir` in step with the language the app
 * shows, so screen readers, hyphenation and right-to-left layout follow it.
 *
 * Sets both now and again whenever the language changes. The language is
 * i18next's `resolvedLanguage`, which is the source language when the browser
 * asks for one the app doesn't ship.
 *
 * @param instance - The started i18next instance to follow.
 * @param root - The element to update. Defaults to `document.documentElement`.
 * @returns A function that stops following the language.
 */
export function syncDocumentLanguage(
  instance: i18n,
  root: HTMLElement = document.documentElement,
): () => void {
  const apply = (): void => {
    const language = instance.resolvedLanguage ?? instance.language;
    root.lang = language;
    root.dir = instance.dir(language);
  };
  apply();
  instance.on("languageChanged", apply);
  return () => instance.off("languageChanged", apply);
}
