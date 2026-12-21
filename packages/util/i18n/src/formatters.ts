import { formatDistance } from "./distance";

/** Formats numbers, dates, times, lists and relative times for one language. */
export interface Formatters {
  /** The language code every formatter uses, such as `en` or `en-XA`. */
  language: string;
  /**
   * Formats a number with the language's separators.
   *
   * @param value - The number to format.
   * @param options - Any `Intl.NumberFormat` options, such as a unit style.
   */
  formatNumber(value: number, options?: Intl.NumberFormatOptions): string;
  /**
   * Formats a date or time. Without options, shows the date in the medium style.
   *
   * @param value - The date, or milliseconds since the Unix epoch.
   * @param options - Any `Intl.DateTimeFormat` options. Add `timeZone` for a
   *   time tied to a place, and show the zone with `timeZoneName`.
   */
  formatDate(
    value: Date | number,
    options?: Intl.DateTimeFormatOptions,
  ): string;
  /**
   * Formats a length of time relative to now, such as "in 5 minutes".
   *
   * @param value - A negative number for the past, a positive one for the future.
   * @param unit - The unit of `value`.
   * @param options - Any `Intl.RelativeTimeFormat` options. Defaults to `numeric: 'auto'`.
   */
  formatRelativeTime(
    value: number,
    unit: Intl.RelativeTimeFormatUnit,
    options?: Intl.RelativeTimeFormatOptions,
  ): string;
  /**
   * Joins items into a list with the language's conjunction, such as "A, B, and C".
   *
   * @param items - The items to join.
   * @param options - Any `Intl.ListFormat` options. Defaults to a conjunction.
   */
  formatList(items: string[], options?: Intl.ListFormatOptions): string;
  /**
   * Formats a distance in the units the language's readers expect, such as
   * "850 ft" or "250 m". See {@link formatDistance} for the rules.
   *
   * @param meters - The distance, in meters.
   */
  formatDistance(meters: number): string;
}

/**
 * Returns a cached `Intl` formatter, creating it on first use.
 *
 * @param cache - The cache to read and fill.
 * @param options - The formatter's options, which identify it in the cache.
 * @param create - Creates the formatter when the cache has none.
 */
function cached<T>(
  cache: Map<string, T>,
  options: object | undefined,
  create: () => T,
): T {
  const key = JSON.stringify(options ?? null);
  const found = cache.get(key);
  if (found) return found;
  const created = create();
  cache.set(key, created);
  return created;
}

/**
 * Creates formatters that use one language through `Intl`.
 *
 * Never reads the browser's default locale, so output matches the language the
 * app shows. The `Intl` objects are cached, because creating them is slow.
 *
 * @param language - The language code to format for, such as `en` or `en-XA`.
 */
export function createFormatters(language: string): Formatters {
  const numbers = new Map<string, Intl.NumberFormat>();
  const dates = new Map<string, Intl.DateTimeFormat>();
  const relatives = new Map<string, Intl.RelativeTimeFormat>();
  const lists = new Map<string, Intl.ListFormat>();
  return {
    language,
    formatNumber: (value, options) =>
      cached(
        numbers,
        options,
        () => new Intl.NumberFormat(language, options),
      ).format(value),
    formatDate: (value, options) =>
      cached(
        dates,
        options,
        () =>
          new Intl.DateTimeFormat(language, options ?? { dateStyle: "medium" }),
      ).format(value),
    formatRelativeTime: (value, unit, options) =>
      cached(
        relatives,
        options,
        () =>
          new Intl.RelativeTimeFormat(language, options ?? { numeric: "auto" }),
      ).format(value, unit),
    formatList: (items, options) =>
      cached(
        lists,
        options,
        () => new Intl.ListFormat(language, options ?? { type: "conjunction" }),
      ).format(items),
    formatDistance: (meters) =>
      formatDistance(meters, language, (value, options) =>
        cached(
          numbers,
          options,
          () => new Intl.NumberFormat(language, options),
        ).format(value),
      ),
  };
}
