import { Table } from "@wintermuted/ui-react";
import { map } from "lodash";
import React from "react";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
  const { routeId } = useParams();

  const filteredArrivals = routeId
    ? filterArrivals(arrivalData, routeId)
    : arrivalData.arrival;

  return (
    <Table responsive={true} aria-label={t("stops.stop.table.label")}>
      <thead>
        <tr>
          <th>
            <span className="wm-sr-only">
              {t("stops.stop.table.routeNumber")}
            </span>
          </th>
          <th>{t("stops.stop.table.route")}</th>
          <th>{t("stops.stop.table.arrivingIn")}</th>
          <th>{t("stops.stop.table.earlyLate")}</th>
          <th>{t("stops.stop.table.times")}</th>
          <th>{t("stops.stop.table.distance")}</th>
        </tr>
      </thead>
      <tbody>{getArrivals(filteredArrivals)}</tbody>
    </Table>
  );
}

export default StopLocationArrivalsTable;
