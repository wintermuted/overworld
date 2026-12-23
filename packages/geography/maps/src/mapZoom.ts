/**
 * Search radii, in feet, and the map zoom levels that fit them, from the
 * smallest radius to the largest.
 */
const RADIUS_ZOOMS: readonly (readonly [feet: number, zoom: number])[] = [
  [250, 19],
  [500, 18],
  [750, 17],
  [1000, 16],
  [1500, 15.5],
  [2000, 15],
  [2500, 14.5],
  [5000, 13.5],
];

/**
 * Returns the map zoom level that fits a nearby-stops search radius.
 *
 * @param radius - The search radius, in feet. A radius between two of 250,
 *   500, 750, 1000, 1500, 2000, 2500 and 5000 gets a zoom between theirs, and
 *   one outside that range gets the nearest end's zoom. A radius that isn't a
 *   finite number gets zoom `16`.
 * @returns The Mapbox zoom level.
 */
export function getNearbyMapZoom(radius: number): number {
  if (!Number.isFinite(radius)) return 16;
  const [smallestFeet, largestZoom] = RADIUS_ZOOMS[0];
  if (radius <= smallestFeet) return largestZoom;
  for (let index = 1; index < RADIUS_ZOOMS.length; index++) {
    const [feet, zoom] = RADIUS_ZOOMS[index];
    if (radius <= feet) {
      const [previousFeet, previousZoom] = RADIUS_ZOOMS[index - 1];
      return (
        previousZoom +
        ((radius - previousFeet) / (feet - previousFeet)) *
          (zoom - previousZoom)
      );
    }
  }
  return RADIUS_ZOOMS[RADIUS_ZOOMS.length - 1][1];
}
