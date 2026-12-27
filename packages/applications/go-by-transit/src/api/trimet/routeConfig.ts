import {
  getAllRoutes as requestAllRoutes,
  getRouteById as requestRouteById,
  getRouteByIdAndDirection as requestRouteByIdAndDirection,
  getSubsequentRouteStops as requestSubsequentRouteStops,
} from "@overworld/trimet-client";
import { fixtureEnabled } from "../util";
import { API_ID, BASE_URL } from "./constants";

const options = { baseUrl: BASE_URL, appId: API_ID };

/**
 * Fetches a route's configuration, with both directions and their stops.
 *
 * @param id - The TriMet route number.
 * @param signal - Cancels the request when aborted. Optional.
 */
export function getRouteById(id: number, signal?: AbortSignal) {
  return requestRouteById(id, options, signal);
}

/**
 * Fetches a route's configuration for one direction, with its stops.
 *
 * @param id - The TriMet route number.
 * @param direction - The TriMet direction ID, `0` or `1`.
 */
export function getRouteByIdAndDirection(id: number, direction: number) {
  return requestRouteByIdAndDirection(id, direction, options);
}

/**
 * Fetches the configuration of every TriMet route, with directions and stops,
 * or returns fixture data when fixtures are enabled.
 */
export function getAllRoutes() {
  return requestAllRoutes({
    ...options,
    useFixtures: fixtureEnabled() === true,
  });
}

/**
 * Fetches the stops of a route in one direction, starting partway along it.
 *
 * @param id - The TriMet route number.
 * @param direction - The TriMet direction ID, `0` or `1`.
 * @param startSeq - The stop sequence number to start from, not a stop location ID.
 */
export function getSubsequentRouteStops(
  id: number,
  direction: number,
  startSeq: number,
) {
  return requestSubsequentRouteStops(id, direction, startSeq, options);
}
