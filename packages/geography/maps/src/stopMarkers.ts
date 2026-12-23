import mapboxgl from "mapbox-gl";
import i18next from "i18next";
import type { Map, MapLayerMouseEvent, MapboxGeoJSONFeature } from "mapbox-gl";
import type { Feature, Point } from "geojson";
import type { ArrivalLocation, StopLocation } from "@overworld/trimet-client";
import {
  STOP_LOCATION_LAYER,
  STOP_LOCATIONS_SOURCE,
  CURRENT_LOCATION_CIRCLE_LAYER,
  CURRENT_LOCATION_CIRCLE,
  CURRENT_LOCATION_RADIUS_LAYER,
  CURRENT_LOCATION_RADIUS,
} from "./consts";
import { stopPopupContent } from "./i18n/stopPopup";

/**
 * The stops to draw on the nearby map, keyed by TriMet stop id. Each stop's
 * popup lists the routes in its `route`, when TriMet sent them.
 */
export type NearbyStopLocations = Record<
  number,
  Pick<StopLocation, "lat" | "lng" | "locid" | "route">
>;

/** Returns the numbers of the routes that serve a stop, each once, in TriMet's order. */
function stopRouteNumbers(stop: NearbyStopLocations[number]) {
  return [...new Set((stop.route ?? []).map(({ route }) => route))];
}

const stopHoverControls = new WeakMap<
  Map,
  {
    dispose: () => void;
    highlight: (stopId?: number) => void;
  }
>();

/**
 * How long the stop popup stays after the pointer leaves its stop, in
 * milliseconds, so the pointer can move onto it.
 */
const POPUP_HIDE_DELAY = 300;

const STOP_DETAIL_MARKER = "stop-detail-marker";

/**
 * Marks one stop on a map with a red dot and a popup with its name and id.
 *
 * Only one stop can be marked at a time. The map must have finished loading.
 *
 * @returns A function that removes the marker and popup.
 * @throws The Mapbox error if the marker can't be added, after removing what
 *   was added.
 */
export function showStopDetailMarker(
  mapBoxMap: Map,
  stop: Pick<ArrivalLocation, "lat" | "lng" | "desc" | "id">,
) {
  mapBoxMap.addSource(STOP_DETAIL_MARKER, {
    type: "geojson",
    data: {
      type: "Feature",
      geometry: { type: "Point", coordinates: [stop.lng, stop.lat] },
      properties: { locid: stop.id },
    },
  });
  let popup: InstanceType<typeof mapboxgl.Popup>;
  try {
    mapBoxMap.addLayer({
      id: STOP_DETAIL_MARKER,
      type: "circle",
      source: STOP_DETAIL_MARKER,
      paint: {
        "circle-color": "#ff0000",
        "circle-emissive-strength": 1,
        "circle-radius": 8,
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2,
      },
    });
    popup = new mapboxgl.Popup({
      anchor: "bottom",
      closeButton: false,
      closeOnClick: false,
      offset: 10,
    });
    popup
      .setLngLat([stop.lng, stop.lat])
      .setDOMContent(
        stopPopupContent(stop.desc, [
          i18next.getFixedT(null, "maps")("stops.stopId", { id: stop.id }),
        ]),
      )
      .addTo(mapBoxMap);
  } catch (error) {
    popup?.remove();
    if (mapBoxMap.getLayer(STOP_DETAIL_MARKER))
      mapBoxMap.removeLayer(STOP_DETAIL_MARKER);
    mapBoxMap.removeSource(STOP_DETAIL_MARKER);
    throw error;
  }
  return () => {
    popup.remove();
    if (mapBoxMap.getLayer(STOP_DETAIL_MARKER))
      mapBoxMap.removeLayer(STOP_DETAIL_MARKER);
    if (mapBoxMap.getSource(STOP_DETAIL_MARKER))
      mapBoxMap.removeSource(STOP_DETAIL_MARKER);
  };
}

/**
 * Removes the stops drawn by {@link setNearbyStops} and their hover popups and
 * click handlers. Does nothing for parts that aren't on the map.
 *
 * @returns The same map, for chaining.
 */
export function removeStopLocationLayers(mapBoxMap: Map) {
  stopHoverControls.get(mapBoxMap)?.dispose();
  stopHoverControls.delete(mapBoxMap);
  let map = mapBoxMap;
  if (mapBoxMap.getLayer(STOP_LOCATION_LAYER)) {
    map = mapBoxMap.removeLayer(STOP_LOCATION_LAYER);
  }

  if (mapBoxMap.getSource(STOP_LOCATIONS_SOURCE)) {
    map = mapBoxMap.removeSource(STOP_LOCATIONS_SOURCE);
  }

  return map;
}

/**
 * Removes the user's location dot and search radius from a map. Does nothing
 * for parts that aren't on the map.
 */
export function removeCurrentLocationMarkers(mapBoxMap: Map) {
  if (mapBoxMap.getLayer(CURRENT_LOCATION_CIRCLE_LAYER)) {
    mapBoxMap.removeLayer(CURRENT_LOCATION_CIRCLE_LAYER);
  }

  if (mapBoxMap.getSource(CURRENT_LOCATION_CIRCLE)) {
    mapBoxMap.removeSource(CURRENT_LOCATION_CIRCLE);
  }

  if (mapBoxMap.getLayer(CURRENT_LOCATION_RADIUS_LAYER)) {
    mapBoxMap.removeLayer(CURRENT_LOCATION_RADIUS_LAYER);
  }

  if (mapBoxMap.getSource(CURRENT_LOCATION_RADIUS)) {
    mapBoxMap.removeSource(CURRENT_LOCATION_RADIUS);
  }
}

/**
 * Draws the stops near the user on a map, with a popup on hover that lists
 * the routes serving that stop.
 *
 * The popup stays while the pointer is over it, and Escape hides it until a
 * stop is next hovered or highlighted. Clicking a stop flies the camera to it
 * at zoom 16. Call {@link removeStopLocationLayers} before calling this again
 * on the same map.
 *
 * @param mapBoxMap - The map to draw on. It must have finished loading.
 * @param stopLocations - The stops to draw.
 * @param handleStopMarkerClick - Called when the user clicks a stop, with its
 *   map feature. The stop id is in `properties.locid`.
 * @returns The same map, for chaining.
 */
export function setNearbyStops(
  mapBoxMap: Map,
  stopLocations: NearbyStopLocations,
  handleStopMarkerClick: (data: MapboxGeoJSONFeature) => void,
) {
  const features: Array<Feature<Point>> = Object.values(stopLocations).map(
    (stopLocation) => {
      return {
        geometry: {
          type: "Point",
          coordinates: [stopLocation.lng, stopLocation.lat],
        },
        properties: {
          locid: stopLocation.locid,
        },
        type: "Feature",
      };
    },
  );

  mapBoxMap.addSource(STOP_LOCATIONS_SOURCE, {
    data: {
      type: "FeatureCollection",
      features,
    },
    type: "geojson",
  });

  mapBoxMap.addLayer({
    id: STOP_LOCATION_LAYER,
    paint: {
      "circle-color": "#4264fb",
      "circle-emissive-strength": 1,
      "circle-radius": 8,
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 2,
    },
    source: STOP_LOCATIONS_SOURCE,
    type: "circle",
  });

  function handleClick(e: MapLayerMouseEvent) {
    const feature = e.features?.[0];
    if (feature?.geometry.type !== "Point") {
      return;
    }
    mapBoxMap.flyTo({
      center: [
        feature.geometry.coordinates[0],
        feature.geometry.coordinates[1],
      ],
    });
    mapBoxMap.setZoom(16);
    handleStopMarkerClick(feature);
  }

  const popup = new mapboxgl.Popup({
    closeButton: false,
    closeOnClick: false,
  });
  let highlightedStop: number | undefined;
  let hoveredMapStop: number | undefined;
  let hoveredLongitude: number;
  let shownStop: number | undefined;
  let pointerOnPopup = false;
  // Set by Escape, and cleared by the next hover or highlight of a stop.
  let dismissed = false;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;

  function cancelHide() {
    clearTimeout(hideTimer);
    hideTimer = undefined;
  }

  function hidePopup() {
    cancelHide();
    popup.remove();
  }

  // The popup's element is new each time it opens.
  popup.on("open", () => {
    const element = popup.getElement();
    element?.addEventListener("mouseenter", () => {
      pointerOnPopup = true;
      cancelHide();
    });
    element?.addEventListener("mouseleave", () => {
      pointerOnPopup = false;
      showPopup();
    });
  });
  popup.on("close", () => {
    shownStop = undefined;
    pointerOnPopup = false;
  });

  function showPopup() {
    const id = hoveredMapStop ?? highlightedStop;
    const stop = id === undefined ? undefined : stopLocations[id];
    if (dismissed) {
      hidePopup();
      return;
    }
    if (!stop) {
      // Waits, so the pointer can move from a stop or list item onto the
      // popup, and keeps it while the pointer is over it.
      if (popup.isOpen() && !pointerOnPopup && hideTimer === undefined) {
        hideTimer = setTimeout(hidePopup, POPUP_HIDE_DELAY);
      }
      return;
    }
    cancelHide();
    if (popup.isOpen() && shownStop === id) {
      return;
    }
    const coordinates: [number, number] = [stop.lng, stop.lat];
    const longitude =
      hoveredMapStop === undefined
        ? mapBoxMap.getCenter().lng
        : hoveredLongitude;

    while (Math.abs(longitude - coordinates[0]) > 180) {
      coordinates[0] += longitude > coordinates[0] ? 360 : -360;
    }

    const t = i18next.getFixedT(null, "maps");
    const routes = stopRouteNumbers(stop);
    popup
      .setLngLat(coordinates)
      .setDOMContent(
        stopPopupContent(undefined, [
          t("stops.stopId", { id: stop.locid }),
          ...(routes.length
            ? [t("stops.routes", { routes: routes.join(", ") })]
            : []),
        ]),
      )
      .addTo(mapBoxMap);
    shownStop = id;
  }

  function handleMouseEnter(e: MapLayerMouseEvent) {
    mapBoxMap.getCanvas().style.cursor = "pointer";
    hoveredMapStop = Number(e.features?.[0]?.properties.locid);
    hoveredLongitude = e.lngLat.lng;
    dismissed = false;
    showPopup();
  }

  function handleMouseLeave() {
    mapBoxMap.getCanvas().style.cursor = "";
    hoveredMapStop = undefined;
    showPopup();
  }

  function dismissOnEscape(event: KeyboardEvent) {
    if (event.key !== "Escape" || event.defaultPrevented || !popup.isOpen()) {
      return;
    }
    dismissed = true;
    hidePopup();
  }

  function dispose() {
    hidePopup();
    mapBoxMap.getCanvas().style.cursor = "";
    mapBoxMap.off("click", STOP_LOCATION_LAYER, handleClick);
    mapBoxMap.off("mouseenter", STOP_LOCATION_LAYER, handleMouseEnter);
    mapBoxMap.off("mouseleave", STOP_LOCATION_LAYER, handleMouseLeave);
    mapBoxMap.off("remove", disposeOnMapRemove);
    document.removeEventListener("keydown", dismissOnEscape);
  }

  // A map can be destroyed without removeStopLocationLayers, and the document
  // listener would otherwise keep it alive.
  function disposeOnMapRemove() {
    dispose();
    stopHoverControls.delete(mapBoxMap);
  }

  mapBoxMap.on("click", STOP_LOCATION_LAYER, handleClick);
  mapBoxMap.on("mouseenter", STOP_LOCATION_LAYER, handleMouseEnter);
  mapBoxMap.on("mouseleave", STOP_LOCATION_LAYER, handleMouseLeave);
  mapBoxMap.on("remove", disposeOnMapRemove);
  document.addEventListener("keydown", dismissOnEscape);
  stopHoverControls.set(mapBoxMap, {
    dispose,
    highlight: (stopId?: number) => {
      if (stopId !== highlightedStop) {
        dismissed = false;
      }
      highlightedStop = stopId;
      showPopup();
    },
  });

  return mapBoxMap;
}

/**
 * Highlights one of the stops drawn by {@link setNearbyStops} in red and shows
 * its popup, as when the user points at it in a list.
 *
 * @param mapBoxMap - The map the stops are drawn on.
 * @param stopId - The TriMet stop id to highlight. Leave it out to clear the
 *   highlight.
 */
export function highlightNearbyStop(mapBoxMap: Map, stopId?: number) {
  updateStopMarkerColor(
    mapBoxMap,
    stopId === undefined ? undefined : String(stopId),
    "#ff0000",
  );
  stopHoverControls.get(mapBoxMap)?.highlight(stopId);
}

/**
 * Colors one of the stops drawn by {@link setNearbyStops}, and resets the
 * others to blue. Does nothing when no stops are on the map.
 *
 * @param mapBoxMap - The map the stops are drawn on.
 * @param stopId - The TriMet stop id, as a decimal string. `undefined` resets
 *   every stop to blue.
 * @param color - The CSS color for the stop.
 */
export function updateStopMarkerColor(
  mapBoxMap: Map,
  stopId: string | undefined,
  color: string,
) {
  if (!mapBoxMap?.getLayer(STOP_LOCATION_LAYER)) {
    return;
  }
  mapBoxMap.setPaintProperty(
    STOP_LOCATION_LAYER,
    "circle-color",
    stopId === undefined
      ? "#4264fb"
      : [
          "case",
          ["==", ["get", "locid"], parseInt(stopId, 10)],
          color,
          "#4264fb",
        ],
  );
}
