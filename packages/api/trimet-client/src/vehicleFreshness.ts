import type { VehiclePosition } from "./interfaces/vehicles";

const MAX_AGE_MS = 90_000;

/**
 * Returns whether a vehicle position is recent enough to show: it hasn't expired and was reported
 * less than 90 seconds ago.
 *
 * @param vehicle - The position's report and expiry times.
 * @param now - The current time, in epoch milliseconds. Use TriMet's clock, such as a snapshot's
 *   `queryTime`, to avoid skew from the device's clock.
 */
export function vehicleIsFresh(
  vehicle: Pick<VehiclePosition, "expires" | "time">,
  now: number,
): boolean {
  return vehicle.expires > now && now - vehicle.time < MAX_AGE_MS;
}

/**
 * Returns whether vehicle trip data is too old to show as live: it was never received, or was
 * received 90 seconds or more ago.
 *
 * @param receivedAt - When the data was received, in epoch milliseconds, or `undefined` if it
 *   hasn't been.
 * @param now - The current time, in epoch milliseconds, on the same clock as `receivedAt`.
 */
export function isVehicleTripStale(
  receivedAt: number | undefined,
  now: number,
): boolean {
  return !receivedAt || now - receivedAt >= MAX_AGE_MS;
}
