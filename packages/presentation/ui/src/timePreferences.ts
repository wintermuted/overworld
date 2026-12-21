/** Whether times use a 12-hour or 24-hour clock. */
export type TimeFormat = "12h" | "24h";
/**
 * The time zone that times are shown in.
 *
 * - `default`: the transit agency's time zone (Pacific time), labelled with
 *   its zone when the device's clock differs.
 * - `local`: the device's time zone.
 * - `utc`: UTC.
 */
export type TimezonePreference = "default" | "local" | "utc";

/** The local storage key for the saved {@link TimeFormat}. */
export const TIME_FORMAT_KEY = "TIME_FORMAT";
/** The local storage key for the saved {@link TimezonePreference}. */
export const TIMEZONE_KEY = "TIMEZONE";

/**
 * Reads a JSON object from local storage.
 *
 * @returns The stored object, or an empty object if the key is missing, the
 *   value isn't a JSON object or storage can't be read.
 */
function readStoredValue(key: string): Record<string, unknown> {
  try {
    const stored = localStorage.getItem(key);
    const value: unknown = stored ? JSON.parse(stored) : {};
    return value !== null && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

/**
 * Returns the clock format saved in local storage, or `undefined` if none is,
 * so the language's usual clock can be used.
 */
export function readStoredTimeFormat(): TimeFormat | undefined {
  const format = readStoredValue(TIME_FORMAT_KEY).format;
  return format === "12h" || format === "24h" ? format : undefined;
}

/** Returns the clock format saved in local storage, or `"12h"` if none is. */
export function fetchStoredTimeFormat(): TimeFormat {
  return readStoredTimeFormat() ?? "12h";
}

/**
 * Returns the time zone preference saved in local storage, or `"default"` if
 * none is.
 */
export function fetchStoredTimezone(): TimezonePreference {
  const timezone = readStoredValue(TIMEZONE_KEY).timezone;
  return timezone === "local" || timezone === "utc" ? timezone : "default";
}

/**
 * Saves the clock format to local storage.
 *
 * @returns `true` if it was saved, `false` if storage can't be written.
 */
export function storeTimeFormat(format: TimeFormat): boolean {
  try {
    localStorage.setItem(TIME_FORMAT_KEY, JSON.stringify({ format }));
    return true;
  } catch {
    return false;
  }
}

/**
 * Saves the time zone preference to local storage. Saving `"default"` removes
 * the stored value.
 *
 * @returns `true` if it was saved, `false` if storage can't be written.
 */
export function storeTimezone(timezone: TimezonePreference): boolean {
  try {
    if (timezone === "default") {
      localStorage.removeItem(TIMEZONE_KEY);
    } else {
      localStorage.setItem(TIMEZONE_KEY, JSON.stringify({ timezone }));
    }
    return true;
  } catch {
    return false;
  }
}
