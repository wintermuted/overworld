/**
 * Converts a vehicle's distance from the stop from feet to miles.
 *
 * Distances under a mile currently return `5280 / feet` rather than the
 * fraction of a mile.
 *
 * @param feet - The distance from the stop, in feet.
 * @returns The distance in miles, or `0` when `feet` is `0`.
 */
export function getDistanceUntilArrival(feet: number): number {
  const MILE = 5280;

  return feet && feet < MILE ? MILE / feet : feet && feet / MILE;
}
