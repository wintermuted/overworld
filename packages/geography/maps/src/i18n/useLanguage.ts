import i18next from "i18next";
import { useSyncExternalStore } from "react";

/** Calls `onChange` whenever the global i18next instance changes language, until the returned function is called. */
function subscribe(onChange: () => void) {
  i18next.on("languageChanged", onChange);
  return () => i18next.off("languageChanged", onChange);
}

/**
 * Returns the language the global i18next instance shows text in, and
 * re-renders the component when it changes, so effects that write catalog text
 * into the map can list it as a dependency.
 */
export function useLanguage() {
  return useSyncExternalStore(subscribe, () => i18next.resolvedLanguage);
}
