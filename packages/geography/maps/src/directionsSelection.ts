import { FeatureCollection, Point } from "geojson";
import i18next from "i18next";
import {
  LngLatBounds,
  Map as MapboxMap,
  MapLayerMouseEvent,
  Marker,
  Popup,
} from "mapbox-gl";
import type { RouteDirectionStop } from "@overworld/trimet-client";
import { addMapboxLayer, removeRoutes } from "./routeLines";
import { exposePopupCloseButton } from "./popupCloseButton";
import { getSelectedRouteSegment } from "@overworld/routing";
import type { RouteGeometryLoader } from "./transitTypes";

/** A route direction and the stops the user picked on it, to show on a map. */
export interface DirectionsSelection {
  /** The TriMet route number. */
  routeId: number;
  /** The route direction, `0` or `1` as TriMet numbers them. */
  direction: number;
  /** The stop where the user boards. */
  origin: RouteDirectionStop;
  /** The stop where the user gets off. Leave it out to show only the origin. */
  destination?: RouteDirectionStop;
  /**
   * The stops the user can pick as a destination. They are shown when there is
   * no `destination` or `showDestinationChoices` is `true`.
   */
  destinationStops?: RouteDirectionStop[];
  /**
   * Whether to show `destinationStops` even when a `destination` is set.
   * Defaults to `false`.
   */
  showDestinationChoices?: boolean;
  /**
   * Called when the user picks one of `destinationStops` as their destination,
   * with that stop. Leave it out to show the stops without letting the user
   * pick one.
   */
  onChooseDestination?: (stop: RouteDirectionStop) => void;
}

const DIRECTIONS_ROUTE = "directions-route";
const DIRECTIONS_STOPS = "directions-stops";

/**
 * Keeps a marker's `aria-expanded` in step with its popup, and moves focus
 * back to the marker when the popup closes while focus is in it.
 *
 * mapbox-gl sets `aria-expanded` only when the marker itself toggles the
 * popup, and leaves focus on `body` when the popup's close button closes it.
 *
 * @param marker - The marker the popup belongs to.
 * @param popup - The marker's popup.
 * @param isRemoved - Returns whether the marker is being removed, when focus
 *   is left where it is.
 */
function syncMarkerPopup(
  marker: Marker,
  popup: Popup,
  isRemoved: () => boolean,
) {
  const element = marker.getElement();
  let container: HTMLElement | undefined;
  let focusInside = false;

  popup.on("open", () => {
    element.setAttribute("aria-expanded", "true");
    container = popup.getElement();
    // mapbox-gl focuses the close button before it fires "open".
    focusInside = !!container?.contains(document.activeElement);
    container?.addEventListener("focusin", () => {
      focusInside = true;
    });
    container?.addEventListener("focusout", (event) => {
      // A focused element that's removed loses focus to nothing, so only a
      // move to another element counts as leaving.
      if (
        event.relatedTarget instanceof Node &&
        !container?.contains(event.relatedTarget)
      ) {
        focusInside = false;
      }
    });
  });

  popup.on("close", () => {
    element.setAttribute("aria-expanded", "false");
    const active = document.activeElement;
    const lostFocus =
      !!container?.contains(active) ||
      (focusInside && (!active || active === document.body));
    container = undefined;
    focusInside = false;
    if (lostFocus && !isRemoved()) {
      element.focus();
    }
  });
}

/**
 * Highlights one of the destination stops drawn by
 * {@link showDirectionsSelection}.
 *
 * Does nothing when no destination stops are on the map.
 *
 * @param map - The map the stops are drawn on.
 * @param stopId - The TriMet stop id to highlight. Leave it out to clear the
 *   highlight.
 */
export function highlightDirectionsStop(map: MapboxMap, stopId?: number) {
  if (!map?.getLayer(DIRECTIONS_STOPS)) {
    return;
  }
  map.setPaintProperty(
    DIRECTIONS_STOPS,
    "circle-color",
    stopId === undefined
      ? ["get", "color"]
      : ["case", ["==", ["get", "locid"], stopId], "#ff0000", ["get", "color"]],
  );
  map.setPaintProperty(
    DIRECTIONS_STOPS,
    "circle-radius",
    stopId === undefined
      ? 8
      : ["case", ["==", ["get", "locid"], stopId], 12, 8],
  );
}

/** Stands in for a stop's name while its message is translated. */
const STOP_NAME = "\uE000";

/**
 * Builds a marker popup's text from a translated message about a stop, with
 * the stop's name in a `<bdi translate="no">`, so browser translation leaves
 * the name alone and it keeps its own direction in right-to-left text.
 *
 * @param message - The translated message, with `stop` in place of the name.
 * @param name - The stop's name.
 * @returns A detached element for `Popup.setDOMContent`.
 */
function stopMessageContent(
  message: (stop: string) => string,
  name: string,
): HTMLElement {
  const [before = "", ...after] = message(STOP_NAME).split(STOP_NAME);
  const content = document.createElement("span");
  content.append(before);
  for (const text of after) {
    const stop = document.createElement("bdi");
    stop.setAttribute("translate", "no");
    stop.textContent = name;
    content.append(stop, text);
  }
  return content;
}

/**
 * Shows a route selection on a map: markers for the origin and destination,
 * the route between them, and any destination stops the user can pick.
 *
 * Moves the camera to fit the selection, and loads the route shape in the
 * background with `getRouteGeometry`, calling `onError` if that fails.
 * Destination stops show a popover with a "Set as destination" button on
 * hover or click. The map must have finished loading.
 *
 * @returns A function that removes everything this added to the map and
 *   cancels the route request.
 */
export function showDirectionsSelection(
  map: MapboxMap,
  {
    routeId,
    direction,
    origin,
    destination,
    destinationStops,
    showDestinationChoices,
    onChooseDestination,
  }: DirectionsSelection,
  onError: () => void,
  getRouteGeometry: RouteGeometryLoader,
): () => void {
  const request = new AbortController();
  let closed = false;
  let removeStopPopover: (() => void) | undefined;
  const candidateStops =
    !destination || showDestinationChoices ? destinationStops : undefined;
  const stops =
    destination && !candidateStops ? [origin, destination] : [origin];
  const t = i18next.getFixedT(null, "maps");
  const markers = stops.map((stop, index) => {
    const values = { stop: stop.desc, id: stop.locid };
    const text = stopMessageContent(
      (name) =>
        index === 0
          ? t("directions.boardAtWithId", { ...values, stop: name })
          : t("directions.getOffAtWithId", { ...values, stop: name }),
      stop.desc,
    );
    const popup = new Popup({ offset: 24 }).setDOMContent(text);
    exposePopupCloseButton(text);
    const marker = new Marker({ color: index === 0 ? "#4264fb" : "#c55316" })
      .setLngLat([stop.lng, stop.lat])
      .setPopup(popup)
      .addTo(map);
    marker
      .getElement()
      .setAttribute(
        "aria-label",
        index === 0
          ? t("directions.boardAt", values)
          : t("directions.getOffAt", values),
      );
    syncMarkerPopup(marker, popup, () => closed);
    return marker;
  });

  if (candidateStops) {
    const stopsById = new Map<number, RouteDirectionStop>(
      candidateStops.map((stop) => [stop.locid, stop]),
    );
    const data: FeatureCollection<Point> = {
      features: Array.from(stopsById.values(), (stop) => ({
        geometry: { type: "Point", coordinates: [stop.lng, stop.lat] },
        properties: {
          color: stop.locid === destination?.locid ? "#c55316" : "#4264fb",
          locid: stop.locid,
        },
        type: "Feature",
      })),
      type: "FeatureCollection",
    };
    map.addSource(DIRECTIONS_STOPS, { data, type: "geojson" });
    map.addLayer({
      id: DIRECTIONS_STOPS,
      paint: {
        "circle-color": ["get", "color"],
        "circle-emissive-strength": 1,
        "circle-radius": 8,
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2,
      },
      source: DIRECTIONS_STOPS,
      type: "circle",
    });

    if (onChooseDestination && stopsById.size) {
      let popup: Popup | undefined;
      let activeStopId: number | undefined;
      let pinned = false;
      let dismissTimer: ReturnType<typeof setTimeout> | undefined;
      const cancelDismiss = () => clearTimeout(dismissTimer);
      const scheduleDismiss = () => {
        cancelDismiss();
        if (!pinned) dismissTimer = setTimeout(() => popup?.remove(), 300);
      };
      const showStop = (event: MapLayerMouseEvent, pin: boolean) => {
        let stop: RouteDirectionStop | undefined;
        let closestDistance = Infinity;
        const features = event.features ?? [];
        for (const feature of features) {
          const candidate = stopsById.get(feature.properties?.locid);
          if (!candidate) continue;
          const distance =
            features.length === 1
              ? 0
              : map
                  .project([candidate.lng, candidate.lat])
                  .distSqr(event.point);
          if (distance < closestDistance) {
            stop = candidate;
            closestDistance = distance;
          }
        }
        if (!stop) return;

        cancelDismiss();
        if (activeStopId === stop.locid) {
          pinned = pinned || pin;
          return;
        }
        if (pinned && !pin) return;
        popup?.remove();
        const content = document.createElement("div");
        content.className = "transit-directions-stop-popover";
        const name = document.createElement("strong");
        name.setAttribute("translate", "no");
        name.textContent = stop.desc;
        const info = document.createElement("small");
        info.textContent = t("directions.stopInfo", {
          id: stop.locid,
          route: routeId,
        });
        const action = document.createElement("button");
        action.type = "button";
        action.className = "wm-btn wm-btn-primary wm-btn-sm";
        action.textContent = t("directions.setDestination");
        const stopPopup = new Popup({
          offset: 8,
          maxWidth: "min(15rem, 75vw)",
          focusAfterOpen: false,
        })
          .setLngLat([stop.lng, stop.lat])
          .setDOMContent(content);
        exposePopupCloseButton(content);
        action.addEventListener("click", () => {
          stopPopup.remove();
          onChooseDestination(stop);
        });
        content.append(name, info, action);
        stopPopup.on("close", () => {
          cancelDismiss();
          popup = undefined;
          activeStopId = undefined;
          pinned = false;
        });
        popup = stopPopup.addTo(map);
        activeStopId = stop.locid;
        pinned = pin;
        stopPopup.getElement().addEventListener("mouseenter", cancelDismiss);
        stopPopup.getElement().addEventListener("mouseleave", scheduleDismiss);
      };
      const openStop = (event: MapLayerMouseEvent) => showStop(event, true);
      const hoverStop = (event: MapLayerMouseEvent) => showStop(event, false);
      const enter = () => {
        map.getCanvas().style.cursor = "pointer";
      };
      const leave = () => {
        map.getCanvas().style.cursor = "";
        scheduleDismiss();
      };
      const dismissOnEscape = (event: KeyboardEvent) => {
        if (event.key === "Escape") popup?.remove();
      };
      map.on("click", DIRECTIONS_STOPS, openStop);
      map.on("mousemove", DIRECTIONS_STOPS, hoverStop);
      map.on("mouseenter", DIRECTIONS_STOPS, enter);
      map.on("mouseleave", DIRECTIONS_STOPS, leave);
      document.addEventListener("keydown", dismissOnEscape);
      removeStopPopover = () => {
        cancelDismiss();
        popup?.remove();
        map.getCanvas().style.cursor = "";
        map.off("click", DIRECTIONS_STOPS, openStop);
        map.off("mousemove", DIRECTIONS_STOPS, hoverStop);
        map.off("mouseenter", DIRECTIONS_STOPS, enter);
        map.off("mouseleave", DIRECTIONS_STOPS, leave);
        document.removeEventListener("keydown", dismissOnEscape);
      };
    }
  }

  function fitSelection(bounds: LngLatBounds) {
    const container = map.getContainer();
    const horizontalPadding = Math.min(48, container.clientWidth / 5);
    const padding = {
      top: Math.min(48, container.clientHeight * 0.45),
      bottom: Math.min(48, container.clientHeight / 5),
      left: horizontalPadding,
      right: horizontalPadding,
    };
    map.fitBounds(bounds, { padding, maxZoom: 16, duration: 500 });
  }

  const bounds = new LngLatBounds(
    [origin.lng, origin.lat],
    [origin.lng, origin.lat],
  );
  if (candidateStops || destination) {
    if (candidateStops) {
      candidateStops.forEach((stop) => bounds.extend([stop.lng, stop.lat]));
    } else if (destination) {
      bounds.extend([destination.lng, destination.lat]);
    }
    fitSelection(bounds);
  } else {
    map.flyTo({ center: [origin.lng, origin.lat], zoom: 16 });
  }

  getRouteGeometry(String(routeId), direction, request.signal)
    .then((feature) => {
      if (!closed) {
        const routeEnd = candidateStops
          ? (candidateStops[candidateStops.length - 1] ?? origin)
          : destination;
        const selected = routeEnd
          ? getSelectedRouteSegment(feature, origin, routeEnd)
          : feature;
        addMapboxLayer(map, selected, DIRECTIONS_ROUTE, {
          "line-color": "#0080ff",
          "line-opacity": 1,
          "line-width": 4,
        });
        if (candidateStops) {
          map.moveLayer(DIRECTIONS_ROUTE, DIRECTIONS_STOPS);
        }
        if (candidateStops || destination) {
          const lines =
            selected.geometry.type === "LineString"
              ? [selected.geometry.coordinates]
              : selected.geometry.coordinates;
          lines.forEach((line) =>
            line.forEach((point) => bounds.extend([point[0], point[1]])),
          );
          fitSelection(bounds);
        }
      }
    })
    .catch(() => {
      if (!closed) {
        onError();
      }
    });

  return () => {
    closed = true;
    request.abort();
    removeStopPopover?.();
    markers.forEach((marker) => marker.remove());
    removeRoutes(
      map,
      candidateStops
        ? [DIRECTIONS_ROUTE, DIRECTIONS_STOPS]
        : [DIRECTIONS_ROUTE],
    );
  };
}
