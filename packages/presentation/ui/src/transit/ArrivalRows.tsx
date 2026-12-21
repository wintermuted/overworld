import { sortBy } from "lodash";
import React from "react";
import type {
  Arrival,
  StopLocation,
  TrimetRoute,
} from "@overworld/trimet-client";
import ArrivalRow, { type ArrivalRowProps } from "./ArrivalRow";
import "./Arrivals.css";

/** Returns a copy of the arrivals sorted by estimated time, earliest first. */
function sortArrivalsByEstimatedTime(arrivals: Arrival[]): Arrival[] {
  return sortBy(arrivals, (arrival: Arrival) => arrival.estimated);
}

/** Returns the route with a route number, or `undefined` if none matches. */
function getArrivalRoute(routes: TrimetRoute[], routeId: number) {
  return routes.find((route: TrimetRoute) => route.route === routeId);
}

/** Returns the arrivals to show: all of them, or only the first five. */
function getVisibleArrivals(
  arrivals: Arrival[],
  showAllArrivals: boolean,
): Arrival[] {
  return showAllArrivals ? arrivals : arrivals.slice(0, 5);
}

/** Props for {@link ArrivalRows}. */
export interface ArrivalRowsProps {
  /** The arrivals to show, in any order. */
  arrivals: Arrival[];
  /** The current time, in milliseconds since the epoch. */
  now: number;
  /** Renders the route badge for a route number and its details. */
  renderRouteIndicator: ArrivalRowProps["renderRouteIndicator"];
  /** Formats a distance in feet for display. */
  formatDistance: ArrivalRowProps["formatDistance"];
  /** The stop, whose routes give each arrival's route details. */
  stopLocation: StopLocation;
  /** Whether to show all arrivals rather than only the first five. */
  showAllArrivals: boolean;
}

/** Shows a table body of arrivals, sorted by estimated time. */
export default class ArrivalRows extends React.Component<ArrivalRowsProps> {
  /**
   * Returns a row for each arrival to show, sorted by estimated time and
   * limited to five unless `showAllArrivals` is `true`.
   */
  public static getRows(
    arrivals: Arrival[],
    now: number,
    renderRouteIndicator: ArrivalRowProps["renderRouteIndicator"],
    stopLocation: StopLocation,
    showAllArrivals: boolean,
    formatDistance: ArrivalRowProps["formatDistance"],
  ) {
    const sortedArrivals = sortArrivalsByEstimatedTime(arrivals);
    const visibleArrivals = getVisibleArrivals(sortedArrivals, showAllArrivals);

    return visibleArrivals.map((arrival: Arrival) => {
      const {
        scheduled,
        estimated,
        feet,
        route: routeId,
        shortSign,
        id,
      } = arrival;

      return (
        <ArrivalRow
          key={id}
          estimated={estimated}
          feet={feet}
          scheduled={scheduled}
          routeId={routeId}
          shortSign={shortSign}
          now={now}
          route={getArrivalRoute(stopLocation.route, routeId)}
          renderRouteIndicator={renderRouteIndicator}
          formatDistance={formatDistance}
        />
      );
    });
  }

  /** Renders the arrival rows in a `tbody`. */
  public render() {
    const {
      arrivals,
      now,
      renderRouteIndicator,
      formatDistance,
      stopLocation,
      showAllArrivals,
    } = this.props;

    return (
      <tbody>
        {ArrivalRows.getRows(
          arrivals,
          now,
          renderRouteIndicator,
          stopLocation,
          showAllArrivals,
          formatDistance,
        )}
      </tbody>
    );
  }
}
