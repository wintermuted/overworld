import { Select, Table } from "@wintermuted/ui-react";
import { map, sortBy } from "lodash";
import React, { useId, useState } from "react";
import FontAwesome from "react-fontawesome";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { Arrival, ArrivalData } from "../../../api/trimet/interfaces/arrivals";
import { useTimeDisplay } from "@overworld/ui";
import ArrivalListItem from "./common/ArrivalListItem";
import "./NearbyRoutes.scss";

/** Props for {@link StopArrivals}. */
interface StopArrivalsParams {
  /** The arrivals at the stop. */
  data: ArrivalData;
  /** The route numbers to show departures for, or empty to show all. */
  selectedRoutes: number[];
}

/**
 * Returns the arrivals sorted by scheduled time, earliest first. Despite the
 * name, estimated times are not used.
 */
function sortArrivalsByEstimated(arrivals: Arrival[]): Arrival[] {
  return sortBy(arrivals, (arrival) => arrival.scheduled);
}

/** Props for {@link ArrivalsTable} and {@link ArrivalList}. */
interface ArrivalsTableParams {
  /** The arrivals at the stop. */
  data: ArrivalData;
}

/**
 * Shows a stop's departures in scheduled order, optionally grouped by route.
 * Only departures on `selectedRoutes` are shown, or all departures when it is
 * empty or left out.
 */
export function ArrivalList({
  data,
  selectedRoutes = [],
}: ArrivalsTableParams & { selectedRoutes?: number[] }) {
  const { t } = useTranslation();
  const { id } = useParams();
  const filterId = useId();
  const [groupBy, setGroupBy] = useState<"none" | "route">("none");
  const sortedArrivals = sortArrivalsByEstimated(data.arrival);
  const filteredArrivals = selectedRoutes.length
    ? sortedArrivals.filter((arrival) => selectedRoutes.includes(arrival.route))
    : sortedArrivals;
  const groups = new Map<number, Arrival[]>();
  filteredArrivals.forEach((arrival) => {
    const group = groups.get(arrival.route) || [];
    group.push(arrival);
    groups.set(arrival.route, group);
  });
  const arrivalsList = (arrivals: Arrival[]) =>
    arrivals.map((arrival) => (
      <ArrivalListItem key={arrival.id} id={id} arrival={arrival} />
    ));

  return (
    <details
      id="stop-departures"
      className="transit-simple-route-direction transit-stop-departures"
      open
    >
      <summary>
        <FontAwesome name="caret-right" aria-hidden="true" />
        {t("nearbyStops.stopArrivals.departures")}
      </summary>
      <div className="transit-stop-departures-group-control">
        <label htmlFor={filterId}>
          {t("nearbyStops.stopArrivals.groupBy")}
        </label>
        <Select
          id={filterId}
          value={groupBy}
          onChange={(event) => {
            if (
              event.target.value === "none" ||
              event.target.value === "route"
            ) {
              setGroupBy(event.target.value);
            }
          }}
        >
          <option value="none">
            {t("nearbyStops.stopArrivals.groupNone")}
          </option>
          <option value="route">
            {t("nearbyStops.stopArrivals.groupRoute")}
          </option>
        </Select>
      </div>
      {filteredArrivals.length ? (
        groupBy === "route" ? (
          Array.from(groups.entries())
            .sort(([a], [b]) => a - b)
            .map(([route, arrivals]) => (
              <section
                className="transit-stop-departures-group"
                key={route}
                aria-label={t("nearbyStops.stopArrivals.route", { route })}
              >
                <h4>{t("nearbyStops.stopArrivals.route", { route })}</h4>
                <ul className="transit-stop-departures-list">
                  {arrivalsList(arrivals)}
                </ul>
              </section>
            ))
        ) : (
          <ul className="transit-stop-departures-list">
            {arrivalsList(filteredArrivals)}
          </ul>
        )
      ) : (
        <p className="transit-route-list-message" role="status">
          {selectedRoutes.length
            ? t("nearbyStops.stopArrivals.noSelectedDepartures")
            : t("nearbyStops.stopArrivals.noDepartures")}
        </p>
      )}
    </details>
  );
}

/**
 * Returns a table row for each arrival, in scheduled order, with its route
 * sign and its estimated and scheduled times.
 *
 * @param data - The arrivals to show.
 * @param formatTime - Formats a time in milliseconds since the epoch.
 * @param t - Translates the text shown when an arrival has no estimate.
 */
function getArrivalRows(
  data: ArrivalData,
  formatTime: (timestamp: number) => string,
  t: TFunction,
) {
  const sortedArrivals = sortArrivalsByEstimated(data.arrival);
  return map(sortedArrivals, (arrival: Arrival) => {
    const estimatedTime = arrival.estimated ? (
      <span translate="no">{formatTime(arrival.estimated)}</span>
    ) : (
      t("nearbyStops.stopArrivals.noEstimate")
    );
    const scheduledTime = formatTime(arrival.scheduled);

    return (
      <tr key={arrival.id}>
        <td>
          <small translate="no">{arrival.shortSign}</small>
        </td>
        <td>
          <small>{estimatedTime}</small>
        </td>
        <td>
          <small translate="no">{scheduledTime}</small>
        </td>
      </tr>
    );
  });
}

/** Shows a stop's arrivals in a table of estimated and scheduled times. */
function ArrivalsTable({ data }: ArrivalsTableParams) {
  const { formatTime } = useTimeDisplay();
  const { t } = useTranslation();
  return (
    <Table responsive={true}>
      <thead>
        <tr>
          <th>{t("nearbyStops.stopArrivals.routeHeader")}</th>
          <th>{t("nearbyStops.stopArrivals.estimatedHeader")}</th>
          <th>{t("nearbyStops.stopArrivals.scheduledHeader")}</th>
        </tr>
      </thead>
      <tbody>{getArrivalRows(data, formatTime, t)}</tbody>
    </Table>
  );
}

/** Shows a stop's departures, limited to the selected routes. */
function StopArrivals({ data, selectedRoutes }: StopArrivalsParams) {
  return <ArrivalList data={data} selectedRoutes={selectedRoutes} />;
}

export default StopArrivals;
