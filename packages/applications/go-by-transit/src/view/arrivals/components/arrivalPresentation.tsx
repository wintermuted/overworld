import React, { useCallback } from "react";
import { METERS_PER_FOOT, useFormatters } from "@overworld/i18n";
import type { TrimetRoute } from "../../../api/trimet/interfaces/types";
import RouteIndicator from "../../../component/route/RouteIndicator";

/**
 * Returns a function that formats a vehicle's distance from the stop, given
 * in feet, in the active locale's units, such as "850 ft", "1.2 mi" or
 * "250 m".
 */
export function useArrivalDistance() {
  const { formatDistance } = useFormatters();
  return useCallback(
    (feet: number) => formatDistance(feet * METERS_PER_FOOT),
    [formatDistance],
  );
}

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
