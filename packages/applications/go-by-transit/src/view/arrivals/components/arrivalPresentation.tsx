import React from "react";
import type { TrimetRoute } from "../../../api/trimet/interfaces/types";
import RouteIndicator from "../../../component/route/RouteIndicator";
import { getDistanceUntilArrival } from "../util";

/**
 * Formats a vehicle's distance from the stop as a whole number of miles.
 *
 * @param feet - The distance from the stop, in feet.
 * @returns The distance as text, such as `"2 miles"`.
 */
export const formatArrivalDistance = (feet: number) => `${Math.round(getDistanceUntilArrival(feet))} miles`;

/**
 * Renders the route indicator shown in an arrival row.
 *
 * @param routeId - The TriMet route number.
 * @param route - The route details. When left out, the indicator is shown
 *   from `routeId` alone.
 * @returns The route indicator element.
 */
export function renderArrivalRoute(routeId: number, route?: TrimetRoute) {
  return <RouteIndicator routeId={routeId} route={route} />;
}
