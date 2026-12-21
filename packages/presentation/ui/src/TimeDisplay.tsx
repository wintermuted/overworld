import React, { createContext, useContext, useMemo, useState } from "react";
import { deviceTimeZone, needsTimeZoneLabel } from "@overworld/i18n";
import { useTranslation } from "react-i18next";
import {
  readStoredTimeFormat,
  fetchStoredTimezone,
  storeTimeFormat,
  storeTimezone,
  TimeFormat,
  TimezonePreference,
} from "./timePreferences";

/**
 * The agency's IANA time zone. Transit times are shown in it unless the user
 * picks the device's time zone or UTC.
 */
export const AGENCY_TIME_ZONE = "America/Los_Angeles";

/** Options for {@link formatDisplayTime}, {@link formatDisplayDay} and {@link formatDisplayDate}. */
export interface DisplayTimeOptions {
  /** The BCP 47 language tag to format for. Defaults to `en`. */
  locale?: string;
  /**
   * The IANA time zone used for the `"default"` preference. Defaults to
   * {@link AGENCY_TIME_ZONE}.
   */
  timeZone?: string;
  /** Whether to include seconds in a time. Defaults to `false`. */
  seconds?: boolean;
  /**
   * The device's IANA time zone, which the `"local"` preference uses and the
   * zone label is decided against. Defaults to the device's.
   */
  deviceTimeZone?: string;
}

/** Returns the IANA time zone a time zone preference shows times in. */
function resolveTimeZone(
  timezone: TimezonePreference,
  { timeZone = AGENCY_TIME_ZONE, deviceTimeZone: device }: DisplayTimeOptions,
): string {
  if (timezone === "utc") return "UTC";
  if (timezone === "local") return device ?? deviceTimeZone();
  return timeZone;
}

/** Returns whether a timestamp in milliseconds is a positive finite number. */
function isDisplayable(timestamp: number): boolean {
  return Number.isFinite(timestamp) && timestamp > 0;
}

/**
 * Returns the clock a language's readers expect: `"12h"` for languages such
 * as US English and `"24h"` for most others.
 *
 * @param locale - The BCP 47 language tag, such as `en` or `de`.
 */
export function localeTimeFormat(locale: string): TimeFormat {
  const cycle = new Intl.DateTimeFormat(locale, {
    hour: "numeric",
  }).resolvedOptions().hourCycle;
  return cycle === "h11" || cycle === "h12" ? "12h" : "24h";
}

/**
 * Formats a timestamp as a time of day for a language, such as "3:05 PM" or
 * "15:05". The time zone's short name is added, such as "3:05 PM PST", when
 * the zone's UTC offset at that instant differs from the device's, so a time
 * never reads as if it were on the device's clock when it isn't.
 *
 * @param timestamp - The time, in milliseconds since the epoch.
 * @param format - Whether to use a 12-hour or 24-hour clock.
 * @param timezone - The user's time zone preference.
 * @param options - The language, the agency's time zone, whether to show
 *   seconds and the device's time zone.
 * @returns The formatted time, or `null` if `timestamp` is not a positive
 *   finite number.
 */
export function formatDisplayTime(
  timestamp: number,
  format: TimeFormat,
  timezone: TimezonePreference,
  options: DisplayTimeOptions = {},
): string | null {
  if (!isDisplayable(timestamp)) return null;
  const timeZone = resolveTimeZone(timezone, options);
  const intlOptions: Intl.DateTimeFormatOptions = {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    ...(format === "12h" ? { hour12: true } : { hourCycle: "h23" }),
  };
  if (options.seconds) {
    intlOptions.second = "2-digit";
  }
  if (needsTimeZoneLabel(timeZone, timestamp, options.deviceTimeZone)) {
    intlOptions.timeZoneName = "short";
  }
  return new Intl.DateTimeFormat(options.locale ?? "en", intlOptions).format(
    timestamp,
  );
}

/**
 * Formats a timestamp as a short day for a language, such as "Mon, Jan 5".
 *
 * @param timestamp - The time, in milliseconds since the epoch.
 * @param timezone - The user's time zone preference.
 * @param options - The language, the agency's time zone and the device's
 *   time zone.
 * @returns The formatted day, or `null` if `timestamp` is not a positive
 *   finite number.
 */
export function formatDisplayDay(
  timestamp: number,
  timezone: TimezonePreference,
  options: DisplayTimeOptions = {},
): string | null {
  if (!isDisplayable(timestamp)) return null;
  return new Intl.DateTimeFormat(options.locale ?? "en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: resolveTimeZone(timezone, options),
  }).format(timestamp);
}

/**
 * Formats a timestamp as a short numeric date for a language, such as
 * "01/05/26" in US English.
 *
 * @param timestamp - The time, in milliseconds since the epoch.
 * @param timezone - The user's time zone preference.
 * @param options - The language, the agency's time zone and the device's
 *   time zone.
 * @returns The formatted date, or `null` if `timestamp` is not a positive
 *   finite number.
 */
export function formatDisplayDate(
  timestamp: number,
  timezone: TimezonePreference,
  options: DisplayTimeOptions = {},
): string | null {
  if (!isDisplayable(timestamp)) return null;
  return new Intl.DateTimeFormat(options.locale ?? "en", {
    month: "2-digit",
    day: "2-digit",
    year: "2-digit",
    timeZone: resolveTimeZone(timezone, options),
  }).format(timestamp);
}

/**
 * The user's time display preferences and formatters that apply them, as
 * provided by {@link TimeDisplayProvider}.
 */
export interface TimeDisplayContextValue {
  /**
   * Whether times use a 12-hour or 24-hour clock: the user's choice, or the
   * language's usual clock until they choose.
   */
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
   * Formats a timestamp in milliseconds as a time of day in the active
   * language with the user's preferences, labelled with its zone when that
   * differs from the device's, or "Time unavailable" if it isn't valid.
   * `timeZone` is the IANA time zone for the `"default"` preference,
   * {@link AGENCY_TIME_ZONE} when left out, and `seconds` adds seconds.
   */
  formatTime: (
    timestamp: number,
    timeZone?: string,
    seconds?: boolean,
  ) => string;
  /**
   * Formats a timestamp in milliseconds as a short day in the active
   * language with the user's time zone preference, or "Date unavailable".
   */
  formatDay: (timestamp: number, timeZone?: string) => string;
  /**
   * Formats a timestamp in milliseconds as a numeric date in the active
   * language with the user's time zone preference, or "Date unavailable".
   */
  formatDate: (timestamp: number, timeZone?: string) => string;
}

const TimeDisplayContext = createContext<TimeDisplayContextValue | null>(null);

/** The preferences and storage state the formatters are built from. */
interface TimeDisplayState {
  /** The clock the user chose, or `undefined` for the language's usual one. */
  format: TimeFormat | undefined;
  /** The user's time zone preference. */
  timezone: TimezonePreference;
  /** Whether the last preference change could not be saved to storage. */
  storageError: boolean;
  /** The device's IANA time zone, or `undefined` to detect it. */
  deviceTimeZone: string | undefined;
}

/**
 * Returns the formatters for a language and set of preferences, using the
 * `ui` namespace for the text shown when a time isn't valid.
 */
function useTimeDisplayValue(
  { format, timezone, storageError, deviceTimeZone: device }: TimeDisplayState,
  setFormat: TimeDisplayContextValue["setFormat"],
  setTimezone: TimeDisplayContextValue["setTimezone"],
): TimeDisplayContextValue {
  const { t, i18n } = useTranslation("ui");
  const locale = i18n.resolvedLanguage ?? i18n.language ?? "en";
  return useMemo<TimeDisplayContextValue>(() => {
    const clock = format ?? localeTimeFormat(locale);
    const options = (
      timeZone?: string,
      seconds?: boolean,
    ): DisplayTimeOptions => ({
      locale,
      timeZone,
      seconds,
      deviceTimeZone: device,
    });
    return {
      format: clock,
      timezone,
      storageError,
      setFormat,
      setTimezone,
      formatTime: (timestamp, timeZone, seconds) =>
        formatDisplayTime(
          timestamp,
          clock,
          timezone,
          options(timeZone, seconds),
        ) ?? t("time.unavailable"),
      formatDay: (timestamp, timeZone) =>
        formatDisplayDay(timestamp, timezone, options(timeZone)) ??
        t("time.dateUnavailable"),
      formatDate: (timestamp, timeZone) =>
        formatDisplayDate(timestamp, timezone, options(timeZone)) ??
        t("time.dateUnavailable"),
    };
  }, [
    format,
    timezone,
    storageError,
    device,
    locale,
    t,
    setFormat,
    setTimezone,
  ]);
}

/** Props for {@link TimeDisplayProvider}. */
export interface TimeDisplayProviderProps {
  /** The content that can read and change the time display preferences. */
  children: React.ReactNode;
  /**
   * The device's IANA time zone, which decides when times are labelled with
   * their zone. Detected from the device when left out.
   */
  deviceTimeZone?: string;
}

/**
 * Provides the user's time display preferences, loaded from and saved to
 * local storage, to the `children` it wraps.
 */
export function TimeDisplayProvider({
  children,
  deviceTimeZone: device,
}: TimeDisplayProviderProps) {
  const [format, setFormatState] = useState(readStoredTimeFormat);
  const [timezone, setTimezoneState] = useState(fetchStoredTimezone);
  const [storageError, setStorageError] = useState(false);
  const setters = useMemo(
    () => ({
      setFormat: (next: TimeFormat) => {
        setFormatState(next);
        setStorageError(!storeTimeFormat(next));
      },
      setTimezone: (next: TimezonePreference) => {
        setTimezoneState(next);
        setStorageError(!storeTimezone(next));
      },
    }),
    [],
  );
  const value = useTimeDisplayValue(
    { format, timezone, storageError, deviceTimeZone: device },
    setters.setFormat,
    setters.setTimezone,
  );

  return (
    <TimeDisplayContext.Provider value={value}>
      {children}
    </TimeDisplayContext.Provider>
  );
}

/** Ignores a preference change when there is no provider to save it. */
const ignoreChange = () => undefined;

/**
 * Returns the time display preferences and formatters from the nearest
 * {@link TimeDisplayProvider}, or the language's defaults, which can't be
 * changed, when there is none.
 */
export function useTimeDisplay(): TimeDisplayContextValue {
  const provided = useContext(TimeDisplayContext);
  const fallback = useTimeDisplayValue(
    {
      format: undefined,
      timezone: "default",
      storageError: false,
      deviceTimeZone: undefined,
    },
    ignoreChange,
    ignoreChange,
  );
  return provided ?? fallback;
}
