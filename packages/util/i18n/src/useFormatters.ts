import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { createFormatters, type Formatters } from "./formatters";

/**
 * Returns formatters for the language the app shows, which change when the
 * language changes.
 *
 * Use these for every number, date, time, list and relative time a reader sees.
 */
export function useFormatters(): Formatters {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? i18n.language;
  return useMemo(() => createFormatters(language), [language]);
}
