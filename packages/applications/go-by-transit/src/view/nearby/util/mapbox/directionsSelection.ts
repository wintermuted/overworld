import type { Map } from "mapbox-gl";
import { showDirectionsSelection as showSelection } from "@overworld/maps/transit";
import type { DirectionsSelection } from "@overworld/maps/transit";
import { getRouteGeometry } from "./routeLines";

export type { DirectionsSelection } from "@overworld/maps/transit";
export { highlightDirectionsStop } from "@overworld/maps/transit";

/**
 * Shows a selected route on a map with markers for the boarding stop and the
 * destination stop, or the stops to choose a destination from, using the
 * app's bundled route shapes.
 *
 * @param map - The map to draw on.
 * @param selection - The route, direction and stops to show.
 * @param onError - Called when the route's shape can't be loaded.
 * @returns A function that removes the selection from the map.
 */
export function showDirectionsSelection(
  map: Map,
  selection: DirectionsSelection,
  onError: () => void,
) {
  return showSelection(map, selection, onError, getRouteGeometry);
}
