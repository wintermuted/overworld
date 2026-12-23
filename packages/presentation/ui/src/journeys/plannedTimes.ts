import { timeZoneOffset } from "@overworld/i18n";
import type { TripPlannerItinerary } from "@overworld/trimet-client";
import { AGENCY_TIME_ZONE } from "../TimeDisplay";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/**
 * The instants TriMet planned for an itinerary and its legs, in milliseconds
 * since the epoch. Each is `undefined` when TriMet gave no time or one that
 * couldn't be read.
 */
export interface PlannedTimes {
  /** When the itinerary departs. */
  start?: number;
  /** When the itinerary arrives. */
  end?: number;
  /** When each leg starts and ends, in the itinerary's leg order. */
  legs: { start?: number; end?: number }[];
}

/** Options for {@link plannedTimes}. */
export interface PlannedTimesOptions {
  /**
   * The current time, in milliseconds since the epoch. An itinerary without a
   * date is taken to run on the day that puts it nearest this time. Defaults
   * to now.
   */
  now?: number;
  /** TriMet's IANA time zone. Defaults to {@link AGENCY_TIME_ZONE}. */
  timeZone?: string;
}

/**
 * Returns the minutes after midnight for a time of day as TriMet writes it,
 * such as `"1:39 PM"`, `"10:00 am"` or `"13:39"`.
 *
 * @returns The minutes, from 0 to 1439, or `undefined` when `text` is missing
 *   or isn't a time of day.
 */
export function clockMinutes(text?: string): number | undefined {
  const match = text
    ?.trim()
    .match(/^(\d{1,2}):(\d{2})(?:\s*([ap])\.?\s*m\.?)?$/i);
  if (!match) return undefined;
  const [hour, minute] = [Number(match[1]), Number(match[2])];
  if (minute > 59) return undefined;
  if (!match[3]) return hour < 24 ? hour * 60 + minute : undefined;
  if (hour < 1 || hour > 12) return undefined;
  return ((hour % 12) + (/p/i.test(match[3]) ? 12 : 0)) * 60 + minute;
}

/**
 * Returns midnight UTC on a day TriMet wrote as `"12/23/2026"`, `"12/23/26"`,
 * `"12-23-2026"` or `"2026-12-23"`, standing for that calendar day.
 *
 * @returns The milliseconds since the epoch, or `undefined` when `text` is
 *   missing or isn't a real date in one of those forms.
 */
function calendarDay(text?: string): number | undefined {
  const value = text?.trim() ?? "";
  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const us = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})$/);
  const [year, month, day] = iso
    ? [iso[1], iso[2], iso[3]].map(Number)
    : us
      ? [Number(us[3]) + (us[3].length === 2 ? 2000 : 0), +us[1], +us[2]]
      : [];
  if (year === undefined) return undefined;
  const midnight = Date.UTC(year, month - 1, day);
  const check = new Date(midnight);
  return check.getUTCMonth() === month - 1 && check.getUTCDate() === day
    ? midnight
    : undefined;
}

/**
 * Returns the instant at which a time zone's clock reads a wall-clock time.
 *
 * @param wallClock - The wall-clock date and time, written as if it were UTC,
 *   in milliseconds since the epoch.
 * @param timeZone - The IANA time zone whose clock it is.
 */
function zonedInstant(wallClock: number, timeZone: string): number {
  const guess = wallClock - timeZoneOffset(timeZone, wallClock) * MINUTE;
  return wallClock - timeZoneOffset(timeZone, guess) * MINUTE;
}

/**
 * Returns the instants of an itinerary's planned times, which TriMet gives as
 * text such as `"1:39 PM"` on its own clock, `America/Los_Angeles`.
 *
 * The times fall on the itinerary's `date`. Without a readable date, they fall
 * on the day before, of or after `now` that puts the departure nearest `now`,
 * because the app plans trips from the current time. A time earlier than the
 * one before it by more than 12 hours is on the next day, so a trip from
 * 11:50 PM to 12:20 AM ends after midnight.
 */
export function plannedTimes(
  itinerary: TripPlannerItinerary,
  { now = Date.now(), timeZone = AGENCY_TIME_ZONE }: PlannedTimesOptions = {},
): PlannedTimes {
  const texts = [
    itinerary.startTime,
    ...itinerary.legs.flatMap((leg) => [leg.startTime, leg.endTime]),
    itinerary.endTime,
  ];
  let previous: number | undefined;
  let days = 0;
  const offsets = texts.map((text) => {
    const minutes = clockMinutes(text);
    if (minutes === undefined) return undefined;
    if (previous !== undefined && minutes < previous - 12 * 60) days += 1;
    previous = minutes;
    return days * DAY + minutes * MINUTE;
  });
  const first = offsets.find((offset) => offset !== undefined);
  let day = calendarDay(itinerary.date);
  if (day === undefined && first !== undefined) {
    const today =
      Math.floor((now + timeZoneOffset(timeZone, now) * MINUTE) / DAY) * DAY;
    day = [today - DAY, today, today + DAY].reduce((best, candidate) =>
      Math.abs(zonedInstant(candidate + first, timeZone) - now) <
      Math.abs(zonedInstant(best + first, timeZone) - now)
        ? candidate
        : best,
    );
  }
  const instants = offsets.map((offset) =>
    offset === undefined || day === undefined
      ? undefined
      : zonedInstant(day + offset, timeZone),
  );
  return {
    start: instants[0],
    end: instants[instants.length - 1],
    legs: itinerary.legs.map((_, index) => ({
      start: instants[1 + index * 2],
      end: instants[2 + index * 2],
    })),
  };
}
