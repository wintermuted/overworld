import { round } from "lodash";
import { formatDisplayTime } from "./TimeDisplay";

/** Returns whether a time in milliseconds is a positive finite number. */
export function isValidTimestamp(time: number): boolean {
  return Number.isFinite(time) && time > 0;
}

/**
 * Formats a time in milliseconds as a compact 12-hour time in the device's
 * time zone, such as "3:05pm", or "Time unavailable" if it isn't valid.
 */
export function getFormattedTime(arrival: number): string {
  const formatted = formatDisplayTime(arrival, "12h", "default");
  return isValidTimestamp(arrival)
    ? formatted.replace(/\s/g, "").toLowerCase()
    : formatted;
}

/**
 * Formats a time in milliseconds as a weekday and 12-hour time with seconds in
 * the device's time zone, such as "Mon, 3:05:09 pm", or "Time unavailable" if
 * it isn't valid.
 */
export function getFormattedLoadTime(time: number): string {
  if (!isValidTimestamp(time)) {
    return "Time unavailable";
  }
  const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(time);
  const clock = formatDisplayTime(time, "12h", "default", undefined, true)
    .replace(/\s+/g, " ").toLowerCase();
  return `${weekday}, ${clock}`;
}

/**
 * Formats how long until a time, such as "5 min" or "1.5 hrs".
 *
 * @param time - The later time, in milliseconds since the epoch.
 * @param toTime - The time to measure from, such as now, in milliseconds since
 *   the epoch.
 * @returns The whole minutes until `time`, or hours to one decimal place from
 *   60 minutes on; "Due" if `time` isn't after `toTime`; or "Time unavailable"
 *   if either time isn't valid.
 */
export function getNormalizedTimeDifference(time: number, toTime: number): string {
  const minutesUntilArrival = getTimeDifferenceInMinutes(time, toTime);
  if (minutesUntilArrival === null) {
    return "Time unavailable";
  }
  if (time <= toTime) {
    return "Due";
  }

  return minutesUntilArrival >= 60
    ? `${round((time - toTime) / 3600000, 1)} hrs`
    : `${minutesUntilArrival} min`;
}

/**
 * Returns the whole minutes from one time to another, rounded towards zero.
 *
 * @param time - The time to measure to, in milliseconds since the epoch.
 * @param toTime - The time to measure from, in milliseconds since the epoch.
 * @returns The minutes, negative if `time` is before `toTime`, or `null` if
 *   either time isn't valid.
 */
export function getTimeDifferenceInMinutes(time: number, toTime: number): number | null {
  if (!isValidTimestamp(time) || !isValidTimestamp(toTime)) {
    return null;
  }
  const minutes = Math.trunc((time - toTime) / 60000);
  return minutes === 0 ? 0 : minutes;
}

/**
 * Formats how long from now until an arrival, using the estimated time when it
 * is valid and the scheduled time otherwise, as
 * {@link getNormalizedTimeDifference} does.
 *
 * @param estimatedArrivalTime - The estimated arrival time, in milliseconds
 *   since the epoch, or `0` when there is no estimate.
 * @param scheduledArrivalTime - The scheduled arrival time, in milliseconds
 *   since the epoch.
 */
export function getTimeUntilArrival(
  estimatedArrivalTime: number,
  scheduledArrivalTime: number
): string {
  const now = Date.now();
  const timeStampToDiff = isValidTimestamp(estimatedArrivalTime)
    ? estimatedArrivalTime
    : scheduledArrivalTime;
  return getNormalizedTimeDifference(timeStampToDiff, now);
}
