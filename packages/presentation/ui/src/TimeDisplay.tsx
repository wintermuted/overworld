import React, { createContext, useContext, useMemo, useState } from "react";
import {
  fetchStoredTimeFormat,
  fetchStoredTimezone,
  storeTimeFormat,
  storeTimezone,
  TimeFormat,
  TimezonePreference
} from "./timePreferences";

/**
 * Formats a timestamp as a time of day, such as "3:05 PM" or "15:05".
 *
 * @param timestamp - The time, in milliseconds since the epoch.
 * @param format - Whether to use a 12-hour or 24-hour clock.
 * @param timezone - The user's time zone preference.
 * @param defaultTimeZone - The IANA time zone used when `timezone` is
 *   `"default"`. The device's time zone is used when left out.
 * @param seconds - Whether to include seconds. Defaults to `false`.
 * @returns The formatted time, or "Time unavailable" if `timestamp` is not a
 *   positive finite number.
 */
export function formatDisplayTime(
  timestamp: number,
  format: TimeFormat,
  timezone: TimezonePreference,
  defaultTimeZone?: string,
  seconds = false
): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return "Time unavailable";
  }
  const options: Intl.DateTimeFormatOptions = {
    hour: "numeric",
    minute: "2-digit",
    ...(format === "12h" ? { hour12: true } : { hourCycle: "h23" })
  };
  if (seconds) {
    options.second = "2-digit";
  }
  if (timezone === "utc") {
    options.timeZone = "UTC";
  } else if (timezone === "default" && defaultTimeZone) {
    options.timeZone = defaultTimeZone;
  }
  return new Intl.DateTimeFormat("en-US", options).format(timestamp);
}

/**
 * Formats a timestamp as a short day, such as "Mon, Jan 5".
 *
 * @param timestamp - The time, in milliseconds since the epoch.
 * @param timezone - The user's time zone preference.
 * @param defaultTimeZone - The IANA time zone used when `timezone` is
 *   `"default"`. The device's time zone is used when left out.
 * @returns The formatted day, or "Date unavailable" if `timestamp` is not a
 *   positive finite number.
 */
export function formatDisplayDay(
  timestamp: number,
  timezone: TimezonePreference,
  defaultTimeZone?: string
): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return "Date unavailable";
  }
  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    month: "short",
    day: "numeric"
  };
  if (timezone === "utc") {
    options.timeZone = "UTC";
  } else if (timezone === "default" && defaultTimeZone) {
    options.timeZone = defaultTimeZone;
  }
  return new Intl.DateTimeFormat("en-US", options).format(timestamp);
}

/**
 * Formats a timestamp as a numeric date, such as "01/05/26".
 *
 * @param timestamp - The time, in milliseconds since the epoch.
 * @param timezone - The user's time zone preference.
 * @param defaultTimeZone - The IANA time zone used when `timezone` is
 *   `"default"`. The device's time zone is used when left out.
 * @returns The formatted date, or "Date unavailable" if `timestamp` is not a
 *   positive finite number.
 */
export function formatDisplayDate(
  timestamp: number,
  timezone: TimezonePreference,
  defaultTimeZone?: string
): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return "Date unavailable";
  }
  const options: Intl.DateTimeFormatOptions = {
    month: "2-digit",
    day: "2-digit",
    year: "2-digit"
  };
  if (timezone === "utc") {
    options.timeZone = "UTC";
  } else if (timezone === "default" && defaultTimeZone) {
    options.timeZone = defaultTimeZone;
  }
  return new Intl.DateTimeFormat("en-US", options).format(timestamp);
}

/**
 * The user's time display preferences and formatters that apply them, as
 * provided by {@link TimeDisplayProvider}.
 */
export interface TimeDisplayContextValue {
  /** Whether times use a 12-hour or 24-hour clock. */
  format: TimeFormat;
  /** The user's time zone preference. */
  timezone: TimezonePreference;
  /** Whether the last preference change could not be saved to storage. */
  storageError: boolean;
  /** Sets the clock format and saves it to local storage. */
  setFormat: (format: TimeFormat) => void;
  /** Sets the time zone preference and saves it to local storage. */
  setTimezone: (timezone: TimezonePreference) => void;
  /**
   * Formats a timestamp in milliseconds as a time of day with the user's
   * preferences. `defaultTimeZone` is the IANA time zone used for the
   * `"default"` preference, and `seconds` adds seconds.
   */
  formatTime: (
    timestamp: number,
    defaultTimeZone?: string,
    seconds?: boolean
  ) => string;
  /**
   * Formats a timestamp in milliseconds as a short day with the user's time
   * zone preference.
   */
  formatDay: (timestamp: number, defaultTimeZone?: string) => string;
  /**
   * Formats a timestamp in milliseconds as a numeric date with the user's time
   * zone preference.
   */
  formatDate: (timestamp: number, defaultTimeZone?: string) => string;
}

const defaultValue: TimeDisplayContextValue = {
  format: "12h",
  timezone: "default",
  storageError: false,
  setFormat: () => undefined,
  setTimezone: () => undefined,
  formatTime: (timestamp, defaultTimeZone, seconds) =>
    formatDisplayTime(timestamp, "12h", "default", defaultTimeZone, seconds),
  formatDay: (timestamp, defaultTimeZone) =>
    formatDisplayDay(timestamp, "default", defaultTimeZone),
  formatDate: (timestamp, defaultTimeZone) =>
    formatDisplayDate(timestamp, "default", defaultTimeZone)
};

const TimeDisplayContext = createContext(defaultValue);

/**
 * Provides the user's time display preferences, loaded from and saved to
 * local storage, to the `children` it wraps.
 */
export function TimeDisplayProvider({
  children
}: {
  children: React.ReactNode;
}) {
  const [format, setFormatState] = useState(fetchStoredTimeFormat);
  const [timezone, setTimezoneState] = useState(fetchStoredTimezone);
  const [storageError, setStorageError] = useState(false);

  const value = useMemo<TimeDisplayContextValue>(
    () => ({
      format,
      timezone,
      storageError,
      setFormat: next => {
        setFormatState(next);
        setStorageError(!storeTimeFormat(next));
      },
      setTimezone: next => {
        setTimezoneState(next);
        setStorageError(!storeTimezone(next));
      },
      formatTime: (timestamp, defaultTimeZone, seconds) =>
        formatDisplayTime(timestamp, format, timezone, defaultTimeZone, seconds),
      formatDay: (timestamp, defaultTimeZone) =>
        formatDisplayDay(timestamp, timezone, defaultTimeZone),
      formatDate: (timestamp, defaultTimeZone) =>
        formatDisplayDate(timestamp, timezone, defaultTimeZone)
    }),
    [format, timezone, storageError]
  );

  return (
    <TimeDisplayContext.Provider value={value}>
      {children}
    </TimeDisplayContext.Provider>
  );
}

/**
 * Returns the time display preferences and formatters from the nearest
 * {@link TimeDisplayProvider}, or 12-hour defaults that can't be changed when
 * there is none.
 */
export function useTimeDisplay(): TimeDisplayContextValue {
  return useContext(TimeDisplayContext);
}
