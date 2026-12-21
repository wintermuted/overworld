import { useVehicleTrip as useTrip } from "@overworld/trimet-client/react";
import { getVehicleTrip } from "../../../api/trimet/vehicleTrip";

/**
 * Returns the progress of a vehicle's trip, loaded from TriMet each time the
 * vehicle's position updates.
 *
 * @param blockId - The vehicle's block ID.
 * @param tripId - The vehicle's trip ID.
 * @param updatedAt - When the vehicle's position was last updated. Nothing is
 *   loaded while it is `undefined`.
 * @param enabled - Whether to load the trip.
 * @returns The trip data, loading state and error code, with a `retry`
 *   function.
 */
export function useVehicleTrip(
  blockId: string,
  tripId: string,
  updatedAt: number | undefined,
  enabled: boolean,
) {
  return useTrip(blockId, tripId, updatedAt, enabled, getVehicleTrip);
}
