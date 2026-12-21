import { isVehicleTripStale, vehicleTripLegs } from "@overworld/trimet-client";
import type {
  VehiclePosition,
  VehicleTripErrorCode,
  VehicleTripSnapshot,
  VehicleTripStop,
  VehicleTripProgressMode,
} from "@overworld/trimet-client";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { Button } from "@wintermuted/ui-react";
import { useTimeDisplay } from "../TimeDisplay";
import type { UiTranslate } from "../timeUtils";
import "./VehicleTripProgress.scss";

/** The state of a request for a vehicle's trip progress. */
export interface VehicleTripProgressState {
  /** The last trip snapshot received. Nothing is loaded yet when left out. */
  data?: VehicleTripSnapshot;
  /**
   * When `data` was received, in milliseconds since the epoch. Used to tell
   * whether the progress is stale.
   */
  receivedAt?: number;
  /** Whether a request is in progress. */
  loading: boolean;
  /** Why the last request failed, if it did. */
  errorCode?: VehicleTripErrorCode;
  /** Requests the trip progress again. */
  retry: () => void;
}

/** Props for {@link VehicleTripProgress}. */
export interface VehicleTripProgressProps {
  /** The vehicle the user chose to follow. */
  selection: VehiclePosition;
  /** The vehicle's latest position. Its heading is unknown when left out. */
  vehicle?: VehiclePosition;
  /** Whether the vehicle's position is fresh enough to follow. */
  tracking: boolean;
  /** Whether the vehicle has moved on to another trip. */
  ended: boolean;
  /** Whether live updates are paused. */
  paused: boolean;
  /** The trip progress request state. */
  result: VehicleTripProgressState;
  /** Whether the map faces north or follows the vehicle's heading. */
  view: "north-up" | "chase";
  /** Called when the user picks a map view, with that view. */
  onViewChange: (view: "north-up" | "chase") => void;
  /** Content shown at the top of the section, such as a detail header. */
  header: React.ReactNode;
  /** A ref to the section element. */
  sectionRef?: React.Ref<HTMLElement>;
  /**
   * The IANA time zone used when the user's time zone preference is
   * `"default"`. The device's time zone is used when left out.
   */
  timeZone?: string;
}

/**
 * Returns the label for a leg, from whether its end stop is canceled, passed
 * or next, and how the progress is known.
 */
function legLabel(
  to: VehicleTripStop,
  next: VehicleTripStop | undefined,
  mode: VehicleTripProgressMode,
  t: UiTranslate,
) {
  if (to.status === "canceled") return t("vehicles.leg.canceled");
  if (to.passed) {
    return mode === "live"
      ? t("vehicles.leg.passed")
      : mode === "last-known"
        ? t("vehicles.leg.passedLastReport")
        : t("vehicles.leg.scheduledPast");
  }
  if (to === next) {
    return mode === "live"
      ? t("vehicles.leg.current")
      : mode === "last-known"
        ? t("vehicles.leg.currentLastReport")
        : t("vehicles.leg.nextScheduled");
  }
  return t("vehicles.leg.upcoming");
}

/** Returns the line naming the followed vehicle and its trip. */
function vehicleLine(selection: VehiclePosition, t: UiTranslate) {
  const values = { id: selection.id, trip: selection.tripId };
  const components = {
    id: <span translate="no" />,
    trip: <span translate="no" />,
  };
  if (selection.type === "bus") {
    return selection.tripId ? (
      <Trans
        t={t}
        i18nKey="vehicles.busTrip"
        values={values}
        components={components}
      />
    ) : (
      <Trans
        t={t}
        i18nKey="vehicles.busTripNotReported"
        values={values}
        components={components}
      />
    );
  }
  return selection.tripId ? (
    <Trans
      t={t}
      i18nKey="vehicles.trainTrip"
      values={values}
      components={components}
    />
  ) : (
    <Trans
      t={t}
      i18nKey="vehicles.trainTripNotReported"
      values={values}
      components={components}
    />
  );
}

/**
 * Shows the progress of a followed vehicle along its trip as stop-to-stop
 * legs, with map view controls and status messages.
 */
export default function VehicleTripProgress({
  selection,
  vehicle,
  tracking,
  ended,
  paused,
  result,
  view,
  onViewChange,
  header,
  sectionRef,
  timeZone,
}: VehicleTripProgressProps) {
  const { t } = useTranslation("ui");
  const { formatTime } = useTimeDisplay();
  const data = result.data;
  const trip = data?.trip;
  const stale = isVehicleTripStale(result.receivedAt, Date.now());
  const mode: VehicleTripProgressMode = trip?.progressAvailable
    ? tracking && !result.errorCode && !stale && !paused
      ? "live"
      : "last-known"
    : "scheduled";
  const legs = trip ? vehicleTripLegs(trip, mode) : [];
  const next = trip?.stops.find(
    (stop) => !stop.passed && stop.status !== "canceled",
  );
  const firstUpcoming = next
    ? Math.max(
        0,
        legs.findIndex((leg) => leg.to.sequence >= next.sequence),
      )
    : legs.length;
  const earlier = legs.slice(0, firstUpcoming);
  const upcoming = legs.slice(firstUpcoming);

  function stopTime(stop: VehicleTripStop) {
    const time = stop.estimated ?? stop.scheduled;
    return time ? (
      <>
        <time dateTime={new Date(time).toISOString()} translate="no">
          {formatTime(time, timeZone)}
        </time>
        <small>
          {stop.estimated
            ? mode === "live"
              ? t("time.status.estimated")
              : t("vehicles.lastEstimate")
            : t("time.status.scheduled")}
        </small>
      </>
    ) : (
      <small>{t("vehicles.timeNotReported")}</small>
    );
  }

  function stopId(stop: VehicleTripStop) {
    return (
      <small>
        <Trans
          t={t}
          i18nKey="vehicles.stopId"
          values={{ id: stop.id }}
          components={{ id: <span translate="no" /> }}
        />
      </small>
    );
  }

  function stopName(stop: VehicleTripStop) {
    return stop.name ? (
      <span translate="no">{stop.name}</span>
    ) : (
      <span>{t("vehicles.unnamedStop")}</span>
    );
  }

  function legList(entries: typeof legs, start: number) {
    return (
      <ol className="transit-follow-legs" start={start}>
        {entries.map((leg) => (
          <li
            key={`${leg.from.sequence}-${leg.to.sequence}`}
            className={leg.current ? "transit-follow-leg-current" : undefined}
            aria-current={leg.current ? "step" : undefined}
          >
            <strong className="transit-follow-leg-status">
              {legLabel(leg.to, next, mode, t)}
            </strong>
            <div className="transit-follow-stop-pair">
              <div>
                {stopName(leg.from)}
                {stopId(leg.from)}
                {stopTime(leg.from)}
              </div>
              <div>
                {stopName(leg.to)}
                {stopId(leg.to)}
                {stopTime(leg.to)}
              </div>
            </div>
            {leg.to.status === "dropOffOnly" && (
              <small>{t("vehicles.dropOffOnly")}</small>
            )}
            {!["normal", "canceled", "dropOffOnly"].includes(leg.to.status) && (
              <small>
                <Trans
                  t={t}
                  i18nKey="vehicles.stopStatus"
                  values={{ status: leg.to.status }}
                  components={{ status: <span translate="no" /> }}
                />
              </small>
            )}
          </li>
        ))}
      </ol>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="transit-follow-trip"
      aria-label={t("vehicles.followingTrip")}
    >
      {header}
      <p>{vehicleLine(selection, t)}</p>
      <p>
        {trip?.destination ? (
          <Trans
            t={t}
            i18nKey="vehicles.destination"
            values={{ destination: trip.destination }}
            components={{ destination: <span translate="no" /> }}
          />
        ) : (
          <span translate="no">{selection.destination}</span>
        )}
      </p>
      <div
        role="group"
        aria-label={t("vehicles.mapView")}
        className="transit-follow-view-controls"
      >
        <Button
          type="button"
          size="sm"
          variant={view === "north-up" ? "primary" : "secondary"}
          aria-pressed={view === "north-up"}
          onClick={() => onViewChange("north-up")}
        >
          {t("vehicles.northUp")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={view === "chase" ? "primary" : "secondary"}
          aria-pressed={view === "chase"}
          onClick={() => onViewChange("chase")}
        >
          {t("vehicles.chaseView")}
        </Button>
      </div>
      {view === "chase" && (
        <p className="transit-trip-note">
          {tracking && vehicle?.bearing === undefined
            ? t("vehicles.chaseNoteNoHeading")
            : t("vehicles.chaseNote")}
        </p>
      )}
      <p role="status">
        {ended ? (
          t("vehicles.status.ended")
        ) : !tracking ? (
          t("vehicles.status.waiting")
        ) : mode === "scheduled" ? (
          t("vehicles.status.scheduleBased")
        ) : mode === "last-known" ? (
          t("vehicles.status.lastKnown")
        ) : next?.name ? (
          <Trans
            t={t}
            i18nKey="vehicles.status.nextStop"
            values={{ stop: next.name }}
            components={{ stop: <span translate="no" /> }}
          />
        ) : next ? (
          <Trans
            t={t}
            i18nKey="vehicles.status.nextStopId"
            values={{ id: next.id }}
            components={{ id: <span translate="no" /> }}
          />
        ) : (
          t("vehicles.status.allPassed")
        )}
      </p>
      {result.loading && !data && tracking && (
        <p role="status">{t("vehicles.loading")}</p>
      )}
      {result.errorCode && (
        <div role="alert">
          <p>
            {result.errorCode === "timedOut"
              ? t("vehicles.errorTimedOut")
              : t("vehicles.errorFailed")}
          </p>
          <Button
            type="button"
            size="sm"
            disabled={!tracking || ended}
            onClick={result.retry}
          >
            {t("vehicles.retry")}
          </Button>
        </div>
      )}
      {data && !trip && <p role="status">{t("vehicles.noTrip")}</p>}
      {data?.partial && <p role="status">{t("vehicles.partial")}</p>}
      {result.receivedAt && (
        <p className="transit-trip-note">
          <Trans
            t={t}
            i18nKey="vehicles.updated"
            values={{ time: formatTime(result.receivedAt, timeZone, true) }}
            components={{ time: <span translate="no" /> }}
          />
        </p>
      )}
      {earlier.length > 0 && (
        <details>
          <summary>
            {mode === "scheduled"
              ? t("vehicles.earlierLegsScheduled", { count: earlier.length })
              : t("vehicles.earlierLegs", { count: earlier.length })}
          </summary>
          {legList(earlier, 1)}
        </details>
      )}
      {legList(upcoming, earlier.length + 1)}
      {trip && legs.length === 0 && <p>{t("vehicles.noLegs")}</p>}
    </section>
  );
}
