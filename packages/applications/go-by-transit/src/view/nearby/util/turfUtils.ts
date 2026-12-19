import distance from "@turf/distance";
import { round } from "lodash";

const MILE_IN_FEET = 5280;

/**
 * Returns the distance between two points, in miles.
 *
 * @param currentLocation - The first point, as `[lng, lat]`.
 * @param arrivalLocation - The second point, as `[lng, lat]`.
 */
export function getDistance(
  currentLocation: number[],
  arrivalLocation: number[]
): number {
  return distance(currentLocation, arrivalLocation, { units: "miles" });
}

/**
 * Returns the distance between two points as text, in feet under a mile and
 * in miles otherwise, such as "250 feet away".
 *
 * @param currentLocation - The first point, as `[lng, lat]`.
 * @param arrivalLocation - The second point, as `[lng, lat]`.
 */
export function getNormalizedDistanceString(
  currentLocation: number[],
  arrivalLocation: number[]
) {
  const distanceFromCurrentLocation = getDistance(
    currentLocation,
    arrivalLocation
  );

  if (distanceFromCurrentLocation < 1) {
    const distanceInFeet = round(MILE_IN_FEET * distanceFromCurrentLocation, 2);

    return `${distanceInFeet} feet away`;
  } else {
    const roundedMiles = round(distanceFromCurrentLocation, 2);

    return `${roundedMiles} miles away`;
  }
}

/**
 * Returns a distance in feet as text, such as "1.5 miles away".
 *
 * Under a mile, the text shows the distance in miles but labels it "feet".
 */
export function getNormalizedDistanceFromFeet(feet: number) {
  const diff = feet / MILE_IN_FEET;

  if (diff < 1) {
    return `${round(diff, 2)} feet away`;
  } else {
    return `${round(diff, 2)} miles away`;
  }
}
