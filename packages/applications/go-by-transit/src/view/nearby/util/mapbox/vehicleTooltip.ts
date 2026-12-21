import type { Map } from "mapbox-gl";
import type { VehiclePosition } from "@overworld/trimet-client";
import { createVehicleTooltips as createTooltips } from "@overworld/maps/transit";
import { ROUTE_DISPLAY } from "../../../../api/trimet/constants";
import { getRouteById } from "../../../../api/trimet/routeConfig";

/**
 * Adds tooltips to a map's vehicle layer that show each vehicle's route and
 * direction, with a button to follow the vehicle.
 *
 * @param map - The map the vehicles are on.
 * @param layer - The ID of the vehicle layer.
 * @param find - Returns the vehicle with an ID and its screen position, or
 *   `undefined` if it isn't shown.
 * @param onFollow - Called when the user chooses to follow a vehicle, with
 *   that vehicle.
 * @returns Controls for opening, refreshing, hiding and removing tooltips.
 */
export function createVehicleTooltips(
  map: Map,
  layer: string,
  find: (
    id: string,
  ) => { vehicle: VehiclePosition; point: [number, number] } | undefined,
  onFollow: (vehicle: VehiclePosition) => void,
) {
  return createTooltips(map, layer, find, onFollow, {
    routeDisplay: ROUTE_DISPLAY,
    getRouteById,
  });
}
