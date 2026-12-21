import { Location } from "../trimet/interfaces/types";
import { fixtureEnabled, useDefaultPortlandLocation } from "../util";
import { geoLocationFixtureData } from "./fixture";
import geoLocateCurrentPosition from "./geoLocateCurrentPosition";

/** Returns a fixed location in central Portland. */
function portlandGeoLocation(): Promise<Location> {
  const location: Location = {
    coords: {
      latitude: 45.5122,
      longitude: -122.6587,
    },
  };

  return Promise.resolve(location);
}

/**
 * Returns the user's current location.
 *
 * Uses a fixed Portland location when the default-location setting is on, and
 * fixture data when fixtures are enabled; otherwise asks the browser's
 * geolocation API, which may prompt the user for permission.
 */
export default function getCurrentPosition(): Promise<Location> {
  if (useDefaultPortlandLocation()) {
    return portlandGeoLocation();
  }

  if (fixtureEnabled()) {
    return geoLocationFixtureData();
  }

  return geoLocateCurrentPosition();
}
