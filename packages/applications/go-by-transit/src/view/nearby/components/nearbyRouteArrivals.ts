import { each, filter, groupBy } from "lodash";
import { WalkingEstimate } from "../../../api/mapbox/walking";
import { Arrival, ArrivalData } from "../../../api/trimet/interfaces/arrivals";
import {
  Direction,
  StopData,
  StopLocation,
  TrimetRoute,
} from "../../../api/trimet/interfaces/types";
import { getDistance } from "../util/turfUtils";

/** A nearby stop served by a route direction, with its upcoming arrivals. */
export interface RouteStop {
  /** The stop. */
  stop: StopLocation;
  /** The route direction's arrivals at this stop, soonest first. */
  arrivals: Arrival[];
  /**
   * The straight-line distance from the current location to the stop, in
   * miles. `undefined` when the current location or the stop's coordinates
   * are unknown.
   */
  distanceMiles?: number;
  /** The walking estimate to the stop. `undefined` when there is none. */
  walkingEstimate?: WalkingEstimate;
}

/**
 * Returns how far away a stop is, for sorting.
 *
 * @param stop - The stop to measure.
 * @param walking - Whether to use the walking distance instead of the
 *   straight-line distance.
 * @returns The walking distance in meters or the straight-line distance in
 *   miles, or `Infinity` when that distance is not available.
 */
function stopDistance(stop: RouteStop, walking: boolean) {
  return walking
    ? stop.walkingEstimate?.status === "ready"
      ? stop.walkingEstimate.meters
      : Infinity
    : (stop.distanceMiles ?? Infinity);
}

/**
 * Returns a route's name without the leading route number, for example
 * `"Hawthorne"` for `"14-Hawthorne"`.
 */
function getRouteName(route: TrimetRoute): string {
  const prefix = `${route.route}-`;
  return route.desc.startsWith(prefix)
    ? route.desc.slice(prefix.length).trimStart()
    : route.desc;
}

/** One direction of a nearby route, with the nearby stops it serves. */
export interface RouteStructure {
  /** The route and direction, as `"{route}-{dir}"`. */
  key: string;
  /** The route. */
  route: TrimetRoute;
  /** The direction of travel. */
  direction: Direction;
  /**
   * The nearby stops this direction serves, nearest first, or by stop ID when
   * distances are unknown.
   */
  stops: RouteStop[];
}
/**
 * Returns when an arrival is expected, preferring the estimated time over
 * the scheduled time.
 *
 * @returns The arrival time in milliseconds since the epoch, or `undefined`
 *   when there is no arrival or no valid time.
 */
export function getArrivalTime(arrival?: Arrival): number | undefined {
  if (!arrival) {
    return undefined;
  }
  const timestamp = arrival.estimated || arrival.scheduled;
  return Number.isFinite(timestamp) && timestamp > 0 ? timestamp : undefined;
}

/** Returns whether a location has finite `[longitude, latitude]` values. */
function hasCurrentLocation(currentLocation: number[]): boolean {
  return Boolean(
    currentLocation?.length >= 2 &&
    Number.isFinite(currentLocation[0]) &&
    Number.isFinite(currentLocation[1]),
  );
}

/**
 * Groups the arrivals at nearby stops by route direction.
 *
 * @param arrivalData - The arrivals at the nearby stops.
 * @param nearbyStops - The nearby stops and the routes that serve them.
 * @param currentLocation - The user's location, as `[longitude, latitude]`.
 *   Distances are left out when it is not a valid location.
 * @param walkingEstimates - The walking estimates by stop ID. When given,
 *   stops are sorted by walking distance instead of straight-line distance.
 * @returns One entry for each route direction, sorted by route number and
 *   then direction.
 */
export function getRouteArrivals(
  arrivalData: ArrivalData,
  nearbyStops: StopData,
  currentLocation: number[],
  walkingEstimates?: ReadonlyMap<number, WalkingEstimate>,
): RouteStructure[] {
  const arrivalsByLocation = groupBy(arrivalData?.arrival || [], "locid");
  const routeDirections = new Map<
    string,
    {
      route: TrimetRoute;
      direction: Direction;
      stops: Map<number, RouteStop>;
    }
  >();
  const locationIsAvailable = hasCurrentLocation(currentLocation);

  each(nearbyStops?.location || [], (stop: StopLocation) => {
    if (stop.locid == null) {
      return;
    }

    each(stop.route || [], (route: TrimetRoute) => {
      each(route.dir || [], (direction: Direction) => {
        const key = `${route.route}-${direction.dir}`;
        let routeDirection = routeDirections.get(key);
        if (!routeDirection) {
          routeDirection = {
            direction,
            route,
            stops: new Map<number, RouteStop>(),
          };
          routeDirections.set(key, routeDirection);
        }

        const stopArrivals = filter(
          arrivalsByLocation[stop.locid],
          (arrival: Arrival) =>
            arrival.route === route.route && arrival.dir === direction.dir,
        ).sort(
          (a, b) =>
            (getArrivalTime(a) ?? Infinity) - (getArrivalTime(b) ?? Infinity),
        );
        const stopHasCoordinates =
          Number.isFinite(stop.lng) && Number.isFinite(stop.lat);

        routeDirection.stops.set(stop.locid, {
          arrivals: stopArrivals,
          distanceMiles:
            locationIsAvailable && stopHasCoordinates
              ? getDistance(currentLocation, [stop.lng, stop.lat])
              : undefined,
          stop,
          walkingEstimate: walkingEstimates?.get(stop.locid),
        });
      });
    });
  });

  return Array.from(routeDirections, ([key, routeDirection]) => ({
    direction: routeDirection.direction,
    key,
    route: routeDirection.route,
    stops: Array.from(routeDirection.stops.values()).sort((a, b) => {
      if (walkingEstimates) {
        return (
          stopDistance(a, true) - stopDistance(b, true) ||
          Number(a.stop.locid) - Number(b.stop.locid)
        );
      }
      if (a.distanceMiles != null && b.distanceMiles != null) {
        return (
          a.distanceMiles - b.distanceMiles ||
          Number(a.stop.locid) - Number(b.stop.locid)
        );
      }
      return Number(a.stop.locid) - Number(b.stop.locid);
    }),
  })).sort(
    (a, b) =>
      a.route.route - b.route.route ||
      a.direction.desc.localeCompare(b.direction.desc) ||
      a.direction.dir - b.direction.dir,
  );
}

/**
 * Returns the route directions that match the selected filters.
 *
 * @param routes - The route directions to filter.
 * @param selectedValues - The selected filters, as `"route:{route}"` to keep
 *   every direction of a route or `"direction:{key}"` to keep one direction.
 * @returns The matching route directions, or all of them when no filters are
 *   selected.
 */
export function filterRouteStructures(
  routes: RouteStructure[],
  selectedValues: string[],
): RouteStructure[] {
  if (selectedValues.length === 0) {
    return routes;
  }

  const selectedRoutes = new Set(
    selectedValues
      .filter((value) => value.startsWith("route:"))
      .map((value) => value.slice("route:".length)),
  );
  const selectedDirections = new Set(
    selectedValues
      .filter((value) => value.startsWith("direction:"))
      .map((value) => value.slice("direction:".length)),
  );

  return routes.filter(
    (route) =>
      selectedRoutes.has(String(route.route.route)) ||
      selectedDirections.has(route.key),
  );
}
/**
 * How nearby routes are ordered.
 *
 * - `arrival`: soonest next arrival first.
 * - `distance`: nearest stop first.
 * - `route`: by route number.
 */
export type RouteSort = "arrival" | "distance" | "route";

/**
 * Groups route directions by route and sorts the routes for display.
 *
 * @param filteredRoutes - The route directions to show.
 * @param sortBy - How to order the routes. Ties are broken by distance and
 *   then route number.
 * @param walkingEnabled - Whether distances are walking distances rather
 *   than straight-line distances.
 * @returns One entry for each route, with its directions, the distance to its
 *   nearest stop, its next arrival time in milliseconds since the epoch, and
 *   its name without the route number. Unknown distances and times are
 *   `Infinity`.
 */
export function getDisplayRoutes(
  filteredRoutes: RouteStructure[],
  sortBy: RouteSort,
  walkingEnabled: boolean,
) {
  const groupedRoutes = new Map<number, RouteStructure[]>();
  filteredRoutes.forEach((route) => {
    const directions = groupedRoutes.get(route.route.route) || [];
    directions.push(route);
    groupedRoutes.set(route.route.route, directions);
  });
  return Array.from(groupedRoutes.values())
    .map((directions) => ({
      directions,
      distance: Math.min(
        ...directions.flatMap((direction) =>
          direction.stops.map((stop) => stopDistance(stop, walkingEnabled)),
        ),
      ),
      nextArrival: Math.min(
        ...directions.flatMap((direction) =>
          direction.stops.map(
            (stop) => getArrivalTime(stop.arrivals[0]) ?? Infinity,
          ),
        ),
      ),
      route: directions[0].route,
      routeName: getRouteName(directions[0].route),
    }))
    .sort((a, b) => {
      if (sortBy === "route") {
        return a.route.route - b.route.route;
      }
      if (sortBy === "distance") {
        return a.distance - b.distance || a.route.route - b.route.route;
      }

      return (
        a.nextArrival - b.nextArrival ||
        a.distance - b.distance ||
        a.route.route - b.route.route
      );
    });
}
