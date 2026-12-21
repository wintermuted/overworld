import { getVehicleTrip as requestVehicleTrip } from "@overworld/trimet-client";
import { fixtureEnabled } from "../util";
import { API_ID, BASE_URL } from "./constants";

export type {
  VehicleTrip,
  VehicleTripSnapshot,
  VehicleTripStop,
} from "@overworld/trimet-client";

/**
 * Fetches the stops and progress of the trip a vehicle is running, or returns
 * fixture data when fixtures are enabled.
 *
 * @param blockId - The vehicle's TriMet block ID.
 * @param tripId - The TriMet trip ID.
 * @param signal - Cancels the request when aborted. Optional.
 */
export function getVehicleTrip(
  blockId: string,
  tripId: string,
  signal?: AbortSignal,
) {
  return requestVehicleTrip(
    blockId,
    tripId,
    {
      baseUrl: BASE_URL,
      appId: API_ID,
      useFixtures: fixtureEnabled() === true,
    },
    signal,
  );
}
