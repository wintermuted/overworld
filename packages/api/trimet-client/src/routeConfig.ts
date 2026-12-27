import { allRoutesFixtureData } from "./fixture/allRoutes";
import type { RouteDataResultSet } from "./interfaces/routes";
import type { TrimetClientOptions } from "./options";
import { getTrimetData } from "./util";

/**
 * Fetches route config from TriMet.
 *
 * `path` is the query part of the URL, such as `route/15/dir/true/stops/true`, with no leading or
 * trailing slash. Aborting `signal` cancels the request. `useFixtures` is ignored.
 *
 * @returns The route config result set.
 */
function requestRouteConfig(
  path: string,
  { baseUrl, appId }: TrimetClientOptions,
  signal?: AbortSignal,
): Promise<RouteDataResultSet> {
  return getTrimetData<RouteDataResultSet>(
    `${baseUrl}V1/routeConfig/json/true/${path}/appID/${appId}`,
    signal,
  );
}

/**
 * Fetches a route by route number, with all its directions and their stops.
 *
 * @param id - The route number.
 * @param options - The client options. `useFixtures` is ignored.
 * @param signal - Cancels the request when aborted. Leave it out to make an uncancelable request.
 * @returns The route config result set, with the route as its only entry.
 */
export async function getRouteById(
  id: number,
  options: TrimetClientOptions,
  signal?: AbortSignal,
): Promise<RouteDataResultSet> {
  return requestRouteConfig(`route/${id}/dir/true/stops/true`, options, signal);
}

/**
 * Fetches one direction of a route, with its stops.
 *
 * @param id - The route number.
 * @param direction - The direction, `0` or `1`.
 * @param options - The client options. `useFixtures` is ignored.
 * @returns The route config result set, with the route as its only entry.
 */
export async function getRouteByIdAndDirection(
  id: number,
  direction: number,
  options: TrimetClientOptions,
): Promise<RouteDataResultSet> {
  return requestRouteConfig(`route/${id}/dir/${direction}/stops/true`, options);
}

/**
 * Fetches every TriMet route, with its directions and their stops.
 *
 * Returns fixture data instead of making a request when `useFixtures` is set.
 *
 * @returns The route config result set.
 */
export async function getAllRoutes(
  options: TrimetClientOptions,
): Promise<RouteDataResultSet> {
  if (options.useFixtures) {
    return allRoutesFixtureData();
  }

  return requestRouteConfig("dir/true/stops/true", options);
}

/**
 * Fetches one direction of a route, with only the stops from a point along it onwards.
 *
 * @param id - The route number.
 * @param direction - The direction, `0` or `1`.
 * @param startSeq - The stop sequence number to start from, the `seq` of a stop in the direction's
 *   stop list, such as `50`. Not a stop location ID.
 * @param options - The client options. `useFixtures` is ignored.
 * @returns The route config result set, with the route as its only entry.
 */
export async function getSubsequentRouteStops(
  id: number,
  direction: number,
  startSeq: number,
  options: TrimetClientOptions,
): Promise<RouteDataResultSet> {
  return requestRouteConfig(
    `route/${id}/dir/${direction}/stops/true/startSeq/${startSeq}`,
    options,
  );
}
