import type { TripPlannerItinerary } from "@overworld/trimet-client";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { useTimeDisplay } from "../TimeDisplay";
import { plannedTimes, type PlannedTimes } from "./plannedTimes";

/**
 * Returns a planned time as the text a message interpolates and the element
 * that holds it.
 *
 * @param formatTime - Formats an instant with the user's time display
 *   settings.
 * @param at - The time's instant, from {@link plannedTimes}.
 * @param text - TriMet's text for the time, such as `"1:39 PM"`.
 * @returns The formatted instant in a plain element, or TriMet's text marked
 *   not to be translated when the time couldn't be read.
 */
export function timeValue(
  formatTime: (at: number) => string,
  at: number | undefined,
  text: string | undefined,
): { text?: string; element: React.ReactElement } {
  return at === undefined
    ? { text, element: <span translate="no" /> }
    : { text: formatTime(at), element: <span /> };
}

/** Returns the instants of an itinerary's planned times, worked out once per itinerary. */
export function usePlannedTimes(itinerary: TripPlannerItinerary): PlannedTimes {
  return React.useMemo(() => plannedTimes(itinerary), [itinerary]);
}

/**
 * Shows a time TriMet planned, formatted with the user's time display
 * settings, or "Time unavailable" when it gave none.
 *
 * `time` is TriMet's text for the time, shown as it is when `at`, the time's
 * instant from {@link plannedTimes}, is `undefined`.
 */
export function LegTime({ time, at }: { time?: string; at?: number }) {
  const { t } = useTranslation("ui");
  const { formatTime } = useTimeDisplay();
  if (at !== undefined) return <span>{formatTime(at)}</span>;
  return time ? (
    <span translate="no">{time}</span>
  ) : (
    <span>{t("time.unavailable")}</span>
  );
}

/**
 * Shows the planned start and end times of a leg, such as "10:00 AM–10:15 AM",
 * using "Time unavailable" for a missing start time and leaving out a missing
 * end time.
 *
 * `start` and `end` are TriMet's text for the times, shown as they are when
 * `startAt` or `endAt`, their instants from {@link plannedTimes}, are
 * `undefined`.
 */
export function LegTimeRange({
  start,
  end,
  startAt,
  endAt,
}: {
  start?: string;
  end?: string;
  startAt?: number;
  endAt?: number;
}) {
  const { t } = useTranslation("ui");
  const { formatTime } = useTimeDisplay();
  const from = timeValue(formatTime, startAt, start);
  const to = timeValue(formatTime, endAt, end);
  if (from.text && to.text) {
    return (
      <Trans
        t={t}
        i18nKey="journeys.timeRange"
        values={{ start: from.text, end: to.text }}
        components={{ start: from.element, end: to.element }}
      />
    );
  }
  if (to.text) {
    return (
      <Trans
        t={t}
        i18nKey="journeys.endOnly"
        values={{ end: to.text }}
        components={{ end: to.element }}
      />
    );
  }
  return from.text
    ? React.cloneElement(from.element, {}, from.text)
    : t("time.unavailable");
}

/**
 * Shows when an itinerary departs and arrives, such as "1:39 PM–2:28 PM",
 * formatted with the user's time display settings. Shows nothing unless
 * TriMet gave both times.
 */
export function ItineraryTimeRange({
  itinerary,
}: {
  /** The itinerary whose times to show. */
  itinerary: TripPlannerItinerary;
}) {
  const times = usePlannedTimes(itinerary);
  if (!itinerary.startTime || !itinerary.endTime) return null;
  return (
    <LegTimeRange
      start={itinerary.startTime}
      end={itinerary.endTime}
      startAt={times.start}
      endAt={times.end}
    />
  );
}
