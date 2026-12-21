// @ts-ignore
import mapboxgl, { Map } from "!mapbox-gl";
import { createThemedMap } from "./themedMap";

/**
 * Creates a Mapbox map that follows the app's light or dark theme.
 *
 * @param lng - The longitude of the map's center.
 * @param lat - The latitude of the map's center.
 * @param mapContainer - A ref to the element the map is drawn in.
 * @param zoom - The initial zoom level.
 * @param interactive - Whether the user can pan and zoom the map. Defaults to
 *   `true`.
 * @returns The new map.
 */
export function initializeMap(
  lng: number,
  lat: number,
  mapContainer: React.RefObject<HTMLElement>,
  zoom: number,
  interactive = true,
): Map {
  mapboxgl.accessToken =
    "pk.eyJ1IjoiamFtZXNvbm55ZWhvbHQiLCJhIjoiY2p3NWoyamV0MTk1dDQ0cGNmdGZkenViMiJ9.TqDD3r62vlPzVgPnYjocsg";

  return createThemedMap({
    center: [lng, lat],
    container: mapContainer.current,
    zoom,
    interactive,
  });
}
