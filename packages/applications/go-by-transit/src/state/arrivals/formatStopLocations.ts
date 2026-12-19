import { getDistance } from "geolib";
import { map, mapKeys } from "lodash";
import { Coords, StopLocation } from "../../api/trimet/interfaces/types";

/** Stops with their distance from a location, by stop location ID. */
export interface StopLocationsDictionary {
  /** The stop with a stop location ID. */
  [locationId: number]: StopLocationWithDistance;
}

/** A stop with its distance from a location. */
export interface StopLocationWithDistance extends StopLocation {
  /** The straight-line distance from the location, in meters. */
  distance: number;
  /** The stop's 0-based position in the list it was built from. */
  distanceOrder: number;
}

/**
 * Returns the straight-line distance between a point and a location, in
 * meters.
 */
function calculateDistance(
  lng: number,
  lat: number,
  currentLocation: Coords,
): number {
  const stopLocation = { latitude: lat, longitude: lng };

  return getDistance(stopLocation, currentLocation);
}

/**
 * Returns the stops with their distance from a location and their position in
 * the list. Stops without routes get an empty `route` array.
 */
function addDistanceToCurrentLocation(
  stopLocation: StopLocation[],
  currentLocation: Coords,
): StopLocationWithDistance[] {
  return map(stopLocation, (location: StopLocation, index) => {
    return {
      ...location,
      route: location.route ?? [],
      distance: calculateDistance(location.lng, location.lat, currentLocation),
      distanceOrder: index,
    };
  });
}

/**
 * Returns stops keyed by stop location ID, with their distance from a location.
 *
 * @param stopLocation - The stops, in the order to record as `distanceOrder`.
 * @param currentLocation - The location to measure distances from.
 */
export default function formatStopLocations(
  stopLocation: StopLocation[],
  currentLocation: Coords,
): StopLocationsDictionary {
  const stopLocationsWithDistance = addDistanceToCurrentLocation(
    stopLocation,
    currentLocation,
  );

  return mapKeys(stopLocationsWithDistance, (location) => {
    const id = location.locid ? location.locid : location.id;

    return id;
  });
}
