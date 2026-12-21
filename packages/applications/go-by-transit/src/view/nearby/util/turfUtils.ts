import distance from "@turf/distance";

/**
 * Returns the distance between two points, in miles.
 *
 * @param currentLocation - The first point, as `[lng, lat]`.
 * @param arrivalLocation - The second point, as `[lng, lat]`.
 */
export function getDistance(
  currentLocation: number[],
  arrivalLocation: number[],
): number {
  return distance(currentLocation, arrivalLocation, { units: "miles" });
}
