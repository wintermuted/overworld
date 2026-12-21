import { loadPlannerPaths as loadPaths } from "@overworld/routing";
import type { TripPlannerItinerary } from "@overworld/trimet-client";
import { getWalkingPath } from "../../../../api/mapbox/walking";
import {
  plannerRouteId,
  plannerTransitColor,
} from "../../../../api/trimet/plannerRouteColors";
import type { PlannerRouteColors } from "../../../../api/trimet/plannerRouteColors";
import { getRouteById } from "../../../../api/trimet/routeConfig";
import { getRouteGeometry } from "./routeLines";

/**
 * Loads the map paths for each leg of trip planner itineraries: route shapes
 * for transit legs and Mapbox walking paths for walking legs.
 *
 * @param itineraries - The itineraries to load paths for.
 * @param signal - Aborts the network requests.
 * @param walkingEnabled - Whether to load walking paths. When `false`,
 *   walking legs get no path.
 * @param routeColors - The colors to draw each route in. When left out, the
 *   default route colors are used.
 * @returns A promise of the paths, as GeoJSON features.
 */
export function loadPlannerPaths(
  itineraries: TripPlannerItinerary[],
  signal: AbortSignal,
  walkingEnabled: boolean,
  routeColors?: PlannerRouteColors,
) {
  return loadPaths(itineraries, signal, walkingEnabled, {
    getRouteById,
    getRouteGeometry,
    getWalkingPath,
    routeId: plannerRouteId,
    transitColor: (leg) => plannerTransitColor(leg, routeColors),
  });
}
