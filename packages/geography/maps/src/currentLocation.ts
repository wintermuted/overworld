import circle from "@turf/circle";
import type { Map } from "mapbox-gl";
import {
  CURRENT_LOCATION_CIRCLE,
  CURRENT_LOCATION_CIRCLE_LAYER,
  CURRENT_LOCATION_RADIUS,
  CURRENT_LOCATION_RADIUS_LAYER,
} from "./consts";

/**
 * Adds a shaded circle to a map to show a search radius around a point.
 *
 * Adds the {@link CURRENT_LOCATION_RADIUS} source and the
 * {@link CURRENT_LOCATION_RADIUS_LAYER} layer, so call it once per map.
 *
 * @param map - The map to draw on. It must have finished loading.
 * @param lng - The longitude of the circle's center.
 * @param lat - The latitude of the circle's center.
 * @param radiusSize - The radius of the circle, in feet.
 * @returns The same map, for chaining.
 */
export function drawCircle(
  map: Map,
  lng: number,
  lat: number,
  radiusSize: number,
): Map {
  const radiusCircle = circle([lng, lat], radiusSize, {
    properties: { foo: "bar" },
    steps: 26,
    units: "feet",
  });

  map.addSource(CURRENT_LOCATION_RADIUS, {
    data: radiusCircle,
    type: "geojson",
  });

  const updatedMap = map.addLayer({
    id: CURRENT_LOCATION_RADIUS_LAYER,
    paint: {
      "fill-color": "#888888",
      "fill-opacity": 0.4,
    },
    source: CURRENT_LOCATION_RADIUS,
    type: "fill",
  });

  return updatedMap;
}

/**
 * Adds a dot for the user's location to a map, with a search radius around it.
 *
 * Adds the current-location sources and layers from `consts`, so call it
 * once per map.
 *
 * @param map - The map to draw on. It must have finished loading.
 * @param lng - The longitude of the user's location.
 * @param lat - The latitude of the user's location.
 * @param radiusSize - The radius of the circle around the dot, in feet.
 * @returns The same map, for chaining.
 */
export function setCurrentLocationMarker(
  map: Map,
  lng: number,
  lat: number,
  radiusSize: number,
): Map {
  map.addSource(CURRENT_LOCATION_CIRCLE, {
    data: {
      geometry: {
        coordinates: [lng, lat],
        type: "Point",
      },
      properties: {},
      type: "Feature",
    },
    type: "geojson",
  });

  map.addLayer({
    id: CURRENT_LOCATION_CIRCLE_LAYER,
    source: CURRENT_LOCATION_CIRCLE,
    paint: {
      "circle-emissive-strength": 1,
    },
    type: "circle",
  });

  return drawCircle(map, lng, lat, radiusSize);
}

/**
 * Adds the user's location and search radius to a map once it has loaded.
 *
 * See {@link setCurrentLocationMarker}.
 *
 * @param map - The map to draw on. It may still be loading.
 * @param lng - The longitude of the user's location.
 * @param lat - The latitude of the user's location.
 * @param radiusSize - The radius of the circle around the dot, in feet.
 * @returns The same map. The marker is added later, on the map's `load` event.
 */
export function initializeCurrentLocationMarker(
  map: Map,
  lng: number,
  lat: number,
  radiusSize: number,
) {
  let updatedMap = map;
  map.on("load", () => {
    updatedMap = setCurrentLocationMarker(map, lng, lat, radiusSize);
  });

  return updatedMap;
}
