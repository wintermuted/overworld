import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { useTimeDisplay } from "@overworld/ui";
import { useFormatters } from "@overworld/i18n";
import type { StopTime, TripTime } from "../util/tripTimes";

/** Shows a stop time as a clock time in the user's chosen time zone. */
export function TripClock({ time }: { time: StopTime }) {
  const { formatTime } = useTimeDisplay();
  return (
    <time dateTime={new Date(time.at).toISOString()} translate="no">
      {formatTime(time.at, "America/Los_Angeles")}
    </time>
  );
}

/**
 * Shows whether a stop time is estimated or scheduled, plus its day when that
 * isn't `today`.
 */
export function TripTimeStatus({
  time,
  today,
}: {
  time: StopTime;
  today: string;
}) {
  const { t } = useTranslation();
  const { formatDay } = useTimeDisplay();
  const day = formatDay(time.at, "America/Los_Angeles");
  const status =
    time.kind === "Estimated"
      ? t("nearbyDirections.tripTimes.estimated")
      : t("nearbyDirections.tripTimes.scheduled");
  if (day === today) {
    return <>{status}</>;
  }
  return (
    <Trans
      t={t}
      i18nKey="nearbyDirections.tripTimes.statusOnDay"
      values={{ status, day }}
      components={{ day: <span translate="no" /> }}
    />
  );
}

/** Shows a stop time's clock time with its status underneath. */
export function TripStopTime({
  time,
  today,
}: {
  time: StopTime;
  today: string;
}) {
  return (
    <>
      <TripClock time={time} />
      <small>
        <TripTimeStatus time={time} today={today} />
      </small>
    </>
  );
}

/**
 * Shows formatted text that must not be translated, such as a duration. Use it
 * as a `<Trans>` component when the text can contain `<`, which a `<Trans>`
 * value can't.
 */
function UntranslatedText({
  text,
}: {
  /** The text to show. */
  text: string;
}) {
  return <span translate="no">{text}</span>;
}

/** The number format for a ride time in minutes, such as "12 min". */
const minutes: Intl.NumberFormatOptions = {
  style: "unit",
  unit: "minute",
  unitDisplay: "short",
};

/**
 * Shows a trip's ride time in whole minutes, such as "12 min" or "<1 min",
 * followed by "ride", with "ride" only for screen readers when `hideRide` is
 * set. Shows nothing when the ride time is unknown.
 */
export function RideDuration({
  trip,
  hideRide = false,
}: {
  trip: TripTime;
  hideRide?: boolean;
}) {
  const { t } = useTranslation();
  const { formatNumber } = useFormatters();
  if (trip.durationMs === undefined) return null;
  const duration =
    trip.durationMs < 60000
      ? t("nearbyDirections.tripTimes.underDuration", {
          duration: formatNumber(1, minutes),
        })
      : formatNumber(Math.round(trip.durationMs / 60000), minutes);
  const components = {
    duration: <UntranslatedText text={duration} />,
    hidden: <span className="wm-sr-only" />,
  };
  return hideRide ? (
    <Trans
      t={t}
      i18nKey="nearbyDirections.tripTimes.rideHidden"
      components={components}
    />
  ) : (
    <Trans
      t={t}
      i18nKey="nearbyDirections.tripTimes.ride"
      components={components}
    />
  );
}
