import { getNearbyStops as requestNearbyStops } from "@overworld/trimet-client";
import type { Location } from "@overworld/trimet-client";
import { fixtureEnabled } from "../util";
import { API_ID, BASE_URL } from "./constants";

/**
 * Fetches the stops near a location, with the routes that serve them, or
 * returns fixture data when fixtures are enabled.
 *
 * @param location - The location to search around.
 * @param radiusInFeet - The search radius, in feet.
 */
export function getNearbyStops(location: Location, radiusInFeet: number) {
  return requestNearbyStops(location, radiusInFeet, {
    baseUrl: BASE_URL,
    appId: API_ID,
    useFixtures: fixtureEnabled() === true,
  });
}
