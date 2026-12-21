import { Location } from "../../trimet/interfaces/types";

/** Returns a fixed fake location, for use when fixtures are enabled. */
export function geoLocationFixtureData(): Promise<Location> {
  return Promise.resolve({
    coords: {
      latitude: 123,
      longitude: 456,
    },
  });
}
