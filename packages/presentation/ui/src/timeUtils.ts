import type { TFunction } from "i18next";

/** The translation function for the `ui` namespace. */
export type UiTranslate = TFunction<"ui">;

/** Returns whether a time in milliseconds is a positive finite number. */
export function isValidTimestamp(time: number): boolean {
  return Number.isFinite(time) && time > 0;
}

/**
 * Formats how long until a time, such as "5 min" or "1.5 hrs", in the
 * language of `t`.
 *
 * @param time - The later time, in milliseconds since the epoch.
 * @param toTime - The time to measure from, such as now, in milliseconds since
 *   the epoch.
 * @param t - The translation function for the `ui` namespace.
 * @returns The whole minutes until `time`, or hours to one decimal place from
 *   60 minutes on; "Due" if `time` isn't after `toTime`; or "Time unavailable"
 *   if either time isn't valid.
 */
export function getNormalizedTimeDifference(
  time: number,
  toTime: number,
  t: UiTranslate,
): string {
  const minutesUntilArrival = getTimeDifferenceInMinutes(time, toTime);
  if (minutesUntilArrival === null) {
    return t("time.unavailable");
  }
  if (time <= toTime) {
    return t("time.due");
  }

  return minutesUntilArrival >= 60
    ? t("time.hours", { count: Math.round((time - toTime) / 360000) / 10 })
    : t("time.minutes", { count: minutesUntilArrival });
}

/**
 * Returns the whole minutes from one time to another, rounded towards zero.
 *
 * @param time - The time to measure to, in milliseconds since the epoch.
 * @param toTime - The time to measure from, in milliseconds since the epoch.
 * @returns The minutes, negative if `time` is before `toTime`, or `null` if
 *   either time isn't valid.
 */
export function getTimeDifferenceInMinutes(
  time: number,
  toTime: number,
): number | null {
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
 * @param t - The translation function for the `ui` namespace.
 */
export function getTimeUntilArrival(
  estimatedArrivalTime: number,
  scheduledArrivalTime: number,
  t: UiTranslate,
): string {
  const now = Date.now();
  const timeStampToDiff = isValidTimestamp(estimatedArrivalTime)
    ? estimatedArrivalTime
    : scheduledArrivalTime;
  return getNormalizedTimeDifference(timeStampToDiff, now, t);
}
