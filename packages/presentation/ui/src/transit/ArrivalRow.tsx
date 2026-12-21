import React from "react";
import { Trans, useTranslation } from "react-i18next";
import type { TrimetRoute } from "@overworld/trimet-client";
import OnTimeIndicator from "../arrivalIndicator/OnTimeIndicator";
import TimeToArrivalIndicator from "../arrivalIndicator/TimeToArrivalIndicator";
import { useTimeDisplay } from "../TimeDisplay";
import "./Arrivals.css";

/** Props for {@link ArrivalRow}. */
export interface ArrivalRowProps {
  /** The scheduled arrival time, in milliseconds since the epoch. */
  scheduled: number;
  /** The estimated arrival time, in milliseconds since the epoch. */
  estimated: number;
  /** The vehicle's distance from the stop, in feet. */
  feet: number;
  /** The TriMet route number. */
  routeId: number;
  /** The short headsign of the arriving vehicle. */
  shortSign: string;
  /** The current time, in milliseconds since the epoch. */
  now: number;
  /** The route's details, if the stop lists the route. */
  route?: TrimetRoute;
  /** Renders the route badge for a route number and its details. */
  renderRouteIndicator: (
    routeId: number,
    route?: TrimetRoute,
  ) => React.ReactNode;
  /** Formats a distance in feet for display. */
  formatDistance: (feet: number) => string;
}

/**
 * Shows one arrival as a table row with its route, headsign, time until
 * arrival, delay, estimated and scheduled times, and distance.
 */
export default function ArrivalRow({
  scheduled,
  estimated,
  feet,
  routeId,
  shortSign,
  now,
  route,
  renderRouteIndicator,
  formatDistance,
}: ArrivalRowProps) {
  const { t } = useTranslation("ui");
  const { formatTime } = useTimeDisplay();

  return (
    <tr>
      <td className="route-indicator-column">
        {renderRouteIndicator(routeId, route)}
      </td>
      <td className="short-sign" translate="no">
        {shortSign}
      </td>
      <td>
        <TimeToArrivalIndicator estimated={estimated} now={now} />
      </td>
      <td>
        <OnTimeIndicator scheduled={scheduled} estimated={estimated} />
      </td>
      <td className="estimated-scheduled-time">
        <small>{t("transit.arrivals.estimatedScheduled")}</small>
        <br />
        <Trans
          t={t}
          i18nKey="transit.arrivals.times"
          values={{
            estimated: formatTime(estimated, undefined, true),
            scheduled: formatTime(scheduled, undefined, true),
          }}
          components={{
            estimated: <span translate="no" />,
            scheduled: <span translate="no" />,
          }}
        />
      </td>
      <td className="distance-in-miles" translate="no">
        {formatDistance(feet)}
      </td>
    </tr>
  );
}
