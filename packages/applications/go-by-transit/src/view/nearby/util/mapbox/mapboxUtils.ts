// @ts-ignore
import mapboxgl from "!mapbox-gl";
import { createThemedMap } from "./themedMap";

/** A map position as `[longitude, latitude]`, the order Mapbox uses. */
export type LngLatCoords = [longitude: number, latitude: number];

/**
 * Creates a Mapbox map at zoom level 16, centered on a location and following
 * the app's light or dark theme.
 *
 * @param mapContainer - The element the map is drawn in.
 * @param currentLocation - The map's center.
 * @returns The new map.
 */
export function mountMapCenteredOnLocation(
  mapContainer: HTMLDivElement,
  currentLocation: LngLatCoords,
) {
  mapboxgl.accessToken =
    "pk.eyJ1IjoiamFtZXNvbm55ZWhvbHQiLCJhIjoiY2p3NWoyamV0MTk1dDQ0cGNmdGZkenViMiJ9.TqDD3r62vlPzVgPnYjocsg";

  return createThemedMap({
    center: [currentLocation[0], currentLocation[1]], // starting position [lng, lat]
    container: mapContainer, // container ID
    zoom: 16, // starting zoom
  });
}
