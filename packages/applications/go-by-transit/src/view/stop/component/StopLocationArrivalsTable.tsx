import { Table } from "@wintermuted/ui-react";
import { map } from "lodash";
import React from "react";
import { useParams } from "react-router-dom";
import { Arrival, ArrivalData } from "../../../api/trimet/interfaces/arrivals";
import StopLocationArrivalRow from "./StopLocationArrivalRow";

/** Returns a table row for each arrival. */
function getArrivals(arrivals: Arrival[]) {
  return map(arrivals, (arrival) => {
    return <StopLocationArrivalRow key={arrival.id} arrival={arrival} />;
  });
}

/**
 * Returns the arrivals for one route.
 *
 * @param arrivals - The arrivals and location data for a stop.
 * @param id - The route ID, as a string from the URL.
 */
function filterArrivals(arrivals: ArrivalData, id) {
  return arrivals.arrival.filter(
    (arrival) => arrival.route === parseInt(id, 10),
  );
}

/** Props for {@link StopLocationArrivalsTable}. */
interface Props {
  /** The arrivals and location data for the stop. */
  arrivalData: ArrivalData;
}

/**
 * Shows a table of a stop's arrivals, limited to one route when the URL has a
 * `routeId` parameter.
 */
function StopLocationArrivalsTable({ arrivalData }: Props) {
  const { routeId } = useParams();

  const filteredArrivals = routeId
    ? filterArrivals(arrivalData, routeId)
    : arrivalData.arrival;

  return (
    <Table responsive={true}>
      <thead>
        <tr>
          <th>
            <span className="wm-sr-only">Route number</span>
          </th>
          <th>Route</th>
          <th>Arriving In</th>
          <th>Early / Late by</th>
          <th>Scheduled / Estimated Arrivals </th>
          <th>Distance to stop</th>
        </tr>
      </thead>
      <tbody>{getArrivals(filteredArrivals)}</tbody>
    </Table>
  );
}

export default StopLocationArrivalsTable;
