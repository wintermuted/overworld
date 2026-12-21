import type { Map } from "mapbox-gl";
import type { VehiclePosition } from "@overworld/trimet-client";
import { createVehicleLayer as createLayer } from "@overworld/maps/transit";
import { ROUTE_DISPLAY } from "../../../../api/trimet/constants";
import { createVehicleTooltips } from "./vehicleTooltip";

export type { VehicleFollowView } from "@overworld/maps/transit";

/**
 * Adds a layer that shows live vehicle positions on a map, with tooltips and
 * the option to follow a vehicle.
 *
 * @param map - The map to draw on.
 * @param onError - Called with `true` when the layer fails to draw or move
 *   the camera, and with `false` when an update succeeds.
 * @param onFollow - Called when the user chooses to follow a vehicle, with
 *   that vehicle.
 * @returns Controls for updating, following and removing the vehicles.
 */
export function createVehicleLayer(
  map: Map,
  onError: (failed: boolean) => void,
  onFollow: (vehicle: VehiclePosition) => void,
) {
  return createLayer(map, onError, onFollow, {
    routeDisplay: ROUTE_DISPLAY,
    createTooltips: createVehicleTooltips,
  });
}
