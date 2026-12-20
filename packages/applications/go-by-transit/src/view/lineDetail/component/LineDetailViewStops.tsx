import { Table } from "@wintermuted/ui-react";
import { filter, flatten, includes, isEmpty, map, mapKeys } from "lodash";
import React from "react";
import FontAwesome from "react-fontawesome";
import { Link } from "react-router-dom";
import { Alert } from "../../../api/trimet/interfaces/alertsData";
import {
  RouteDirectionStop,
  RouteStopDirection,
  TrimetRoute,
} from "../../../api/trimet/interfaces/routes";
import Loading from "../../loading/Loading";
import "./LineDetailView.scss";

/**
 * Returns a table row for each stop, linking to the stop and marking stops
 * that have alerts.
 *
 * @param stops - The stops to show.
 * @param stopsWithAlerts - The location IDs of stops that have alerts.
 */
function getRouteDirectionStops(
  stops: RouteDirectionStop[],
  stopsWithAlerts: number[],
) {
  return map(stops, (stop) => {
    const stopHasAlert = includes(stopsWithAlerts, stop.locid);

    return (
      <tr>
        <td>
          <Link className="transit-line-stop-id" to={`/stop/${stop.locid}`}>
            {stop.locid}
          </Link>
        </td>
        <td>
          <small>{stop.desc}</small>
        </td>
        <td>
          <small>{stop.dir}</small>
        </td>
        <td>
          {stopHasAlert && (
            <span>
              <FontAwesome name="bell-exclamation" /> Alerts
            </span>
          )}
        </td>
      </tr>
    );
  });
}

/**
 * Returns a column for each direction of a route, with a table of its stops.
 *
 * @param routeDirections - The directions of the route.
 * @param stopsWithAlerts - The location IDs of stops that have alerts.
 */
function getRouteDirections(
  routeDirections: RouteStopDirection[],
  stopsWithAlerts: number[],
) {
  return map(routeDirections, (routeDirection) => {
    return (
      <div className="transit-column">
        <header>
          <h3 style={{ fontSize: "1rem" }}>{routeDirection.desc}</h3>
          <Table responsive={true}>
            <thead>
              <tr>
                <th>Stop ID</th>
                <th>Name</th>
                <th>Direction</th>
                <th>Alerts</th>
              </tr>
            </thead>
            <tbody>
              {getRouteDirectionStops(routeDirection.stop, stopsWithAlerts)}
            </tbody>
          </Table>
        </header>
      </div>
    );
  });
}

/** Props for {@link LineDetailViewStops}. */
interface Props {
  /** The route whose stops to show. Shows a spinner if it has no `dir`. */
  route: TrimetRoute;
  /** The route's alerts, used to mark the stops they affect. */
  alertsData: Alert[];
}

/**
 * Shows a table of a route's stops for each direction, marking stops that
 * have alerts.
 */
export default function LineDetailViewStops(props: Props) {
  const { route, alertsData } = props;

  if (!route.dir) {
    return <Loading />;
  }

  const mappedAlerts = flatten(
    map(alertsData, (alert: Alert) =>
      map(alert.location, (location) => location.id),
    ),
  );

  return (
    <div className="transit-columns">
      {getRouteDirections(route.dir, mappedAlerts)}
    </div>
  );
}
