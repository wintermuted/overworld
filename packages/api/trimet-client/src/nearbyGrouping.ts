import { flatten, groupBy, map, mapKeys, mapValues } from "lodash";
import type {
  Direction,
  StopData,
  StopLocation,
  TrimetRoute,
} from "./interfaces/types";

/** TriMet routes grouped by route number, with one entry for each route and first direction. */
type RoutesById = Record<string, TrimetRoute[]>;
/** The directions (`0` or `1`) that each nearby route runs in, keyed by route number. */
export type NearbyRoutesDictionary = Record<number, { directions: number[] }>;
/** Stops keyed by their location ID. */
export type StopLocationsDictionary = Record<number, StopLocation>;

/**
 * Groups the routes that serve a set of stops by route number.
 *
 * Each route appears once for each distinct first direction, however many of the stops it serves,
 * and a route without directions appears once. Stops without a `route` list add no routes.
 */
export function processRoutes(stopData: StopData): RoutesById {
  const routes = stopData.location.map((location: StopLocation) => {
    return (location.route ?? []).map((route: TrimetRoute) => route);
  });
  const mappedKeys = mapKeys(
    flatten(routes),
    (item: TrimetRoute) => `${item.route}-${item.dir?.[0]?.dir}`,
  );

  return groupBy(mappedKeys, (key: TrimetRoute) => key.route);
}

/**
 * Returns the directions of each route in a grouping from {@link processRoutes}.
 *
 * A direction can appear more than once when several entries of a route share it.
 */
export function getNearbyRouteIds(
  nearbyRoutes: RoutesById,
): NearbyRoutesDictionary {
  return mapValues(nearbyRoutes, (routes: TrimetRoute[]) => {
    const directions = map(routes, (route: TrimetRoute) => {
      return map(route.dir, (dir: Direction) => {
        return dir.dir;
      });
    });

    return {
      directions: flatten(directions),
    };
  });
}

/** Returns the stops of a stops response keyed by their location ID, `locid` or else `id`. */
export function getStopLocations(
  nearbyStops: StopData,
): StopLocationsDictionary {
  return mapKeys(nearbyStops.location, (location: StopLocation) => {
    return location.locid ?? location.id;
  });
}
