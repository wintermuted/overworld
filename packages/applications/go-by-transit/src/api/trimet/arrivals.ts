import { getArrivals as requestArrivals } from "@overworld/trimet-client";
import { fixtureEnabled } from "../util";
import { API_ID, BASE_URL } from "./constants";

/**
 * Fetches upcoming arrivals at one or more stops from the TriMet API, or
 * returns fixture data when fixtures are enabled.
 *
 * @param stopLocationIds - Stop location IDs joined with commas, like
 *   `"123,456"`.
 * @param minutes - How far ahead to look for arrivals, in minutes.
 */
export function getArrivals(stopLocationIds: string, minutes: number) {
  return requestArrivals(stopLocationIds, minutes, {
    baseUrl: BASE_URL,
    appId: API_ID,
    useFixtures: fixtureEnabled() === true,
  });
}
