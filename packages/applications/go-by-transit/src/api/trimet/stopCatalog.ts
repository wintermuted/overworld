import {
  buildStopCatalog as indexStops,
  normalizeRouteColor,
} from "@overworld/trimet-client";
import type { StopCatalog as IndexedStopCatalog } from "@overworld/trimet-client";
import { ROUTE_DISPLAY } from "./constants";
import type { RouteDataResultSet } from "./interfaces/routes";
import { PLANNER_BUS_COLOR } from "./plannerRouteColors";
import type { PlannerRouteColors } from "./plannerRouteColors";
import { getAllRoutes } from "./routeConfig";

export { searchStopCatalog, stopMode } from "@overworld/trimet-client";
export type { StopCatalogStop, StopMode } from "@overworld/trimet-client";

/**
 * The stop catalog built from every TriMet route, with the route colors the
 * trip planner uses.
 */
export interface StopCatalog extends IndexedStopCatalog {
  /** When the route data was fetched, as an ISO 8601 string. */
  receivedAt?: string;
  /** Colors for rail, streetcar and FX routes, by route number. */
  plannerRouteColors?: PlannerRouteColors;
}

let catalogRequest: Promise<StopCatalog> | undefined;

/**
 * Builds a stop catalog from TriMet route configuration data.
 *
 * Rail, streetcar and FX routes keep their own colors, and other buses use
 * {@link PLANNER_BUS_COLOR}.
 */
export function buildStopCatalog(data: RouteDataResultSet): StopCatalog {
  const plannerRouteColors = new Map<number, string>();
  const catalog = indexStops(data, (route, mode) => {
    if (
      mode === "Streetcar" ||
      (mode === "Rail" &&
        (route.route === 203 || Boolean(ROUTE_DISPLAY[route.route]))) ||
      /^\s*FX\s*\d+\b/i.test(route.desc)
    ) {
      const color = normalizeRouteColor(route.routeColor);
      if (color) {
        plannerRouteColors.set(route.route, color);
        return color;
      }
    }
    return mode === "Bus" ? PLANNER_BUS_COLOR : undefined;
  });
  return { ...catalog, plannerRouteColors };
}

/**
 * Fetches every TriMet route and returns a stop catalog built from them.
 *
 * The request is shared: later calls return the same promise until it fails.
 *
 * @param forceRefresh - Whether to fetch again even if a request was already
 *   made. Defaults to `false`.
 */
export function getStopCatalog(forceRefresh = false): Promise<StopCatalog> {
  if (!forceRefresh && catalogRequest) {
    return catalogRequest;
  }

  const request = getAllRoutes().then((data) => ({
    ...buildStopCatalog(data),
    receivedAt: new Date().toISOString(),
  }));
  catalogRequest = request;
  request.catch(() => {
    if (catalogRequest === request) {
      catalogRequest = undefined;
    }
  });
  return request;
}
