import type { Map } from "mapbox-gl";
import type { RouteConfigRoute } from "@overworld/trimet-client";
import { showRouteInfo as showInfo } from "@overworld/maps/transit";
import { getRouteGeometry } from "./routeLines";

export { highlightRouteInfoStop } from "@overworld/maps/transit";

/**
 * Shows a route's shape and stops on a map, with a popup for the hovered
 * stop.
 *
 * @param map - The map to draw on.
 * @param route - The route to show.
 * @param onError - Called when the route's shape can't be loaded.
 * @param onStopClick - Called when the user clicks a stop, with its ID.
 * @param canFit - Returns whether the map may zoom to fit the route. Defaults
 *   to always.
 * @param isActive - Returns whether the map responds to hovering and clicking
 *   stops. Defaults to always.
 * @returns A function that removes the route from the map.
 */
export function showRouteInfo(
  map: Map,
  route: RouteConfigRoute,
  onError: () => void,
  onStopClick?: (stopId: number) => void,
  canFit = () => true,
  isActive = () => true,
) {
  return showInfo(
    map,
    route,
    onError,
    getRouteGeometry,
    onStopClick,
    canFit,
    isActive,
  );
}
