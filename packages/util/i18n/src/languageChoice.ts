import type { i18n } from "i18next";

/** The `localStorage` key that holds the language the reader picked. */
export const LANGUAGE_STORAGE_KEY = "language";

/**
 * Switches to the language the reader picked in a language picker, and saves
 * it so later visits start in it. A `?lng=` link still takes priority.
 *
 * If storage is blocked or full, the language changes for this visit only.
 *
 * @param instance - The started i18next instance.
 * @param language - The language code the reader picked, such as `es`.
 */
export async function chooseLanguage(
  instance: i18n,
  language: string,
): Promise<void> {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Storage can be off or full. The language still changes for this visit.
  }
  await instance.changeLanguage(language);
}
