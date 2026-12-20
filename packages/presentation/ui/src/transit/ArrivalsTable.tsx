import { Table } from "@wintermuted/ui-react";
import React from "react";
import type { Arrival, StopLocation } from "@overworld/trimet-client";
import type { ArrivalRowProps } from "./ArrivalRow";
import ArrivalRows from "./ArrivalRows";
import "./Arrivals.css";

/** Props for {@link ArrivalsTable}. */
export interface ArrivalsTableProps {
  /** The arrivals to show, in any order. The table isn't shown when unset. */
  arrivals: Arrival[];
  /** Whether arrivals are loading. Not currently used. */
  loading: boolean;
  /** The current time, in milliseconds since the epoch. */
  now: number;
  /** Renders the route badge for a route number and its details. */
  renderRouteIndicator: ArrivalRowProps["renderRouteIndicator"];
  /** Formats a distance in feet for display. */
  formatDistance: ArrivalRowProps["formatDistance"];
  /** The stop, whose routes give each arrival's route details. */
  stopLocation: StopLocation;
  /** Whether to show all arrivals rather than only the first five. */
  showMore: boolean;
}

/** Shows a table of arrivals at a stop, sorted by estimated time. */
export default class ArrivalsTable extends React.Component<ArrivalsTableProps> {
  /** Renders the arrivals table, or nothing if there are no arrivals. */
  public render() {
    const {
      arrivals,
      now,
      renderRouteIndicator,
      formatDistance,
      stopLocation,
      showMore,
    } = this.props;

    if (!arrivals) {
      return null;
    }

    return (
      <Table responsive={true}>
        <thead>
          <tr>
            <th>
              <span className="wm-sr-only">Route</span>
            </th>
            <th>Name</th>
            <th>Arrival</th>
            <th>On Time</th>
            <th>Estimated / Scheduled</th>
            <th>Distance</th>
          </tr>
        </thead>
        <ArrivalRows
          arrivals={arrivals}
          renderRouteIndicator={renderRouteIndicator}
          formatDistance={formatDistance}
          stopLocation={stopLocation}
          now={now}
          showAllArrivals={showMore}
        />
      </Table>
    );
  }
}
