import type { Map } from "mapbox-gl";
import { getRouteGeometry as loadGeometry } from "@overworld/routing";
import {
  setRoutes as installRoutes,
  showNearbyRouteLines as showLines,
} from "@overworld/maps/transit";
import type { NearbyRouteDirections } from "@overworld/maps/transit";

export {
  addMapboxLayer,
  removeRoutes,
  NEARBY_ROUTE_LINES,
} from "@overworld/maps/transit";

/**
 * Loads the shape of a route direction from the app's bundled GeoJSON files.
 *
 * @param routeId - The route number.
 * @param directionId - The route direction, `0` or `1`.
 * @param signal - Aborts the request. Optional.
 * @returns A promise of the route's line feature.
 */
export function getRouteGeometry(
  routeId: string,
  directionId: number,
  signal?: AbortSignal,
) {
  return loadGeometry(routeId, directionId, {
    baseUrl: process.env.PUBLIC_URL || "",
    signal,
  });
}

/**
 * Draws the lines of nearby routes on a map, using the app's bundled route
 * shapes.
 *
 * @returns A function that removes the lines and stops loading them.
 */
export function showNearbyRouteLines(map: Map, routes: NearbyRouteDirections) {
  return showLines(map, routes, getRouteGeometry);
}

/**
 * Adds a line layer to a map for each nearby route direction, using the
 * app's bundled route shapes.
 *
 * @returns A promise of the IDs of the added layers.
 */
export function setRoutes(map: Map, routes: NearbyRouteDirections) {
  return installRoutes(map, routes, getRouteGeometry);
}
