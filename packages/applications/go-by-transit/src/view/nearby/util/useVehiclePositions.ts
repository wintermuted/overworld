import { useMemo } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import { useVehiclePositions as usePositions } from "@overworld/trimet-client/react";
import type { VehicleViewport } from "@overworld/trimet-client/react";
import type { VehicleBounds } from "@overworld/trimet-client";
import { getVehicles } from "../../../api/trimet/vehicles";

export type { VehicleFeed } from "@overworld/trimet-client/react";

/**
 * Returns a map's visible area as `[west, south, east, north]` in degrees,
 * covering all longitudes when the view wraps around the world.
 */
function viewportBounds(map: MapboxMap): VehicleBounds {
  const bounds = map.getBounds();
  const wrap = (longitude: number) =>
    ((((longitude + 180) % 360) + 360) % 360) - 180;
  const west = wrap(bounds.getWest());
  const east = wrap(bounds.getEast());
  const wholeWorld = bounds.getEast() - bounds.getWest() >= 360 || west > east;
  return [
    wholeWorld ? -180 : west,
    Math.max(-90, bounds.getSouth()),
    wholeWorld ? 180 : east,
    Math.min(90, bounds.getNorth()),
  ];
}

/**
 * Returns the live positions of TriMet vehicles in a map's visible area,
 * polled every 15 seconds and reloaded when the map moves.
 *
 * @param map - The map whose visible area to load vehicles for. Nothing is
 *   loaded until it is set.
 * @param enabled - Whether to load vehicles.
 * @param vehicleId - The ID of a vehicle to load on its own, such as one
 *   being followed. When left out, all vehicles in the area are loaded.
 * @returns The vehicle feed and its status, with a `retry` function.
 */
export function useVehiclePositions(
  map: MapboxMap | undefined,
  enabled: boolean,
  vehicleId?: string,
) {
  const viewport = useMemo<VehicleViewport | undefined>(
    () =>
      map && {
        getBounds: () => viewportBounds(map),
        subscribeMove(listener) {
          map.on("moveend", listener);
          return () => {
            map.off("moveend", listener);
          };
        },
        subscribeRemove(listener) {
          map.on("remove", listener);
          return () => {
            map.off("remove", listener);
          };
        },
      },
    [map],
  );
  return usePositions(viewport, enabled, getVehicles, vehicleId);
}
