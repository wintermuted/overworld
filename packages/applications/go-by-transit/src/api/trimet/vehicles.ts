import { getVehicles as requestVehicles } from "@overworld/trimet-client";
import type { VehicleBounds } from "@overworld/trimet-client";
import { fixtureEnabled } from "../util";
import { API_ID, BASE_URL } from "./constants";

export { VehicleRequestError } from "@overworld/trimet-client";

/**
 * Fetches TriMet vehicle positions, or returns fixture data when fixtures are
 * enabled.
 *
 * @param bounds - The map area to find vehicles in. May be `undefined` only
 *   when `vehicleId` is given.
 * @param signal - Cancels the request when aborted. Optional.
 * @param vehicleId - Limits the result to one vehicle. When left out, all
 *   vehicles in `bounds` are returned.
 */
export function getVehicles(
  bounds: VehicleBounds | undefined,
  signal?: AbortSignal,
  vehicleId?: string,
) {
  return requestVehicles(
    bounds,
    {
      baseUrl: BASE_URL,
      appId: API_ID,
      useFixtures: fixtureEnabled() === true,
    },
    signal,
    vehicleId,
  );
}
