import React, { useEffect, useId, useMemo, useState } from "react";
import i18next from "i18next";
import {
  LngLatBounds,
  Map as MapboxMap,
  MapMouseEvent,
  Marker,
  Popup,
} from "mapbox-gl";
import type { TripPlannerItinerary } from "@overworld/trimet-client";
import type { PlannerPath, PlannerPathProperties } from "@overworld/routing";
import type { Feature, FeatureCollection } from "geojson";
import { useLanguage } from "../i18n/useLanguage";
import { actionText, itineraryStops } from "./plannerStops";
import "./PlannerPaths.scss";

/** The map shapes of trip plan itineraries. */
export interface PlannerPathsResult {
  /**
   * One line per itinerary leg, with the itinerary and leg indexes in its
   * properties.
   */
  data: FeatureCollection<PlannerPath, PlannerPathProperties>;
}

/**
 * Loads the map shapes of trip plan itineraries.
 *
 * Takes the itineraries, a signal that cancels the request, and whether to
 * include walking legs. The promise rejects if the shapes can't be loaded.
 */
export type PlannerPathRequest = (
  itineraries: TripPlannerItinerary[],
  signal: AbortSignal,
  walkingEnabled: boolean,
) => Promise<PlannerPathsResult>;

/** The state of the trip plan map, for showing status messages. */
export interface PlannerMapStatus {
  /** Whether the itinerary shapes failed to load or draw. */
  mapError: boolean;
  /** The loaded leg shapes of the selected itinerary. */
  selectedPaths: Feature<PlannerPath, PlannerPathProperties>[];
  /** Whether some legs of the selected itinerary have no shape. */
  incomplete: boolean;
}

const SOURCE = "planner-itineraries";
const OTHER = `${SOURCE}-alternatives`;
const CASING = `${SOURCE}-selected-casing`;
const ACTIVE = `${SOURCE}-selected`;
const OTHER_WALK = `${OTHER}-walk`;
const ACTIVE_WALK = `${ACTIVE}-walk`;
const HIGHLIGHT = `${ACTIVE}-highlight`;
const HIGHLIGHT_WALK = `${HIGHLIGHT}-walk`;

/** Props for {@link PlannerPaths}. */
export interface PlannerPathsProps {
  /** The map to draw on. Nothing is drawn until it is set. */
  map?: MapboxMap;
  /**
   * Whether to take the paths off the map for now, keeping them loaded.
   * Defaults to `false`.
   */
  suspended?: boolean;
  /** The trip plan itineraries to show. */
  itineraries: TripPlannerItinerary[];
  /** The index of the selected itinerary in `itineraries`. */
  selected: number;
  /**
   * The index of an itinerary to emphasize instead of the selected one, such
   * as while the user hovers it in a list. Leave it out to emphasize
   * `selected`.
   */
  previewTrip?: number;
  /** Whether to load and show walking legs. */
  walkingEnabled: boolean;
  /**
   * The index of a leg of the selected itinerary to highlight. Leave it out to
   * highlight none.
   */
  highlightedLeg?: number;
  /**
   * Called when the user points at a leg of the selected itinerary on the map,
   * with the leg's index, or with no argument when they point away.
   */
  onMapLeg: (leg?: number) => void;
  /** Loads the itinerary shapes. */
  loadPaths: PlannerPathRequest;
  /** Returns the status content to show for the map's current state. */
  renderStatus: (status: PlannerMapStatus) => React.ReactNode;
}

/**
 * Draws trip plan itineraries on a Mapbox map, with the selected one on top
 * and markers for its stops. Fits the map to the itineraries when they load.
 * Shows only the content from `renderStatus`.
 */
export default function PlannerPaths({
  map: plannerMap,
  suspended,
  itineraries,
  selected,
  previewTrip,
  walkingEnabled,
  highlightedLeg,
  onMapLeg,
  loadPaths,
  renderStatus,
}: PlannerPathsProps) {
  const map = suspended ? undefined : plannerMap;
  const includeWalking = walkingEnabled && Boolean(plannerMap);
  const [loaded, setLoaded] = useState<{
    itineraries: TripPlannerItinerary[];
    includeWalking: boolean;
    loadPaths: PlannerPathRequest;
    paths: PlannerPathsResult;
  }>();
  const result =
    loaded?.itineraries === itineraries &&
    loaded.includeWalking === includeWalking &&
    loaded.loadPaths === loadPaths
      ? loaded.paths
      : undefined;
  const emphasizedTrip =
    previewTrip !== undefined &&
    result?.data.features.some(
      ({ properties }) => properties.trip === previewTrip,
    )
      ? previewTrip
      : selected;
  const emphasizedLeg =
    emphasizedTrip === selected ? highlightedLeg : undefined;
  const [mapError, setMapError] = useState(false);
  const mapEmphasis = React.useRef(emphasizedTrip);
  const mapHighlight = React.useRef(emphasizedLeg);
  const applySelection = React.useRef<() => void>(undefined);
  const stopsByTrip = useMemo(
    () => itineraries.map(itineraryStops),
    [itineraries],
  );
  const selectedStops = stopsByTrip[selected];
  const popupIdPrefix = useId();
  const language = useLanguage();
  const lastFit = React.useRef<{ map: MapboxMap; result: typeof result }>(
    undefined,
  );
  const suspendedInputs = React.useRef<{
    itineraries: TripPlannerItinerary[];
    includeWalking: boolean;
    loadPaths: PlannerPathRequest;
  }>(undefined);
  useEffect(() => {
    if (suspended)
      suspendedInputs.current = { itineraries, includeWalking, loadPaths };
  }, [suspended, itineraries, includeWalking, loadPaths]);

  useEffect(() => {
    if (!map || !selectedStops?.length) return;
    let activePopup: Popup | undefined;
    const t = i18next.getFixedT(null, "maps");
    const markers = selectedStops.map((stop) => {
      const name = stop.name ?? t("planner.stopName", { id: stop.id });
      const actions = Array.from(stop.actions.values(), actionText);
      const element = document.createElement("button");
      element.type = "button";
      element.setAttribute("role", "button");
      element.className = "transit-planner-stop-marker";
      element.setAttribute(
        "aria-label",
        actions
          .map((action) => t("planner.actionAtStop", { action, stop: name }))
          .join(t("planner.actionSeparator")),
      );
      element.setAttribute("aria-expanded", "false");
      element.textContent =
        stop.board && stop.exit ? "↕" : stop.board ? "↑" : "↓";
      const content = document.createElement("div");
      content.id = `${popupIdPrefix}-trip-stop-${stop.id}`;
      const title = document.createElement("strong");
      if (stop.name !== undefined) title.setAttribute("translate", "no");
      title.textContent = name;
      const id = document.createElement("small");
      id.textContent = t("planner.stopId", { id: stop.id });
      const list = document.createElement("ul");
      actions.forEach((action) => {
        const row = document.createElement("li");
        row.textContent = action;
        list.appendChild(row);
      });
      content.append(title, id, list);
      const popup = new Popup({
        className: "transit-planner-stop-popup",
        closeButton: false,
        focusAfterOpen: false,
        offset: 15,
      })
        .setLngLat(stop.point)
        .setDOMContent(content);
      popup.on("close", () => {
        element.setAttribute("aria-expanded", "false");
        element.removeAttribute("aria-controls");
        if (activePopup === popup) activePopup = undefined;
      });
      element.addEventListener("click", (event) => {
        event.stopPropagation();
        if (popup.isOpen()) {
          popup.remove();
          return;
        }
        activePopup?.remove();
        activePopup = popup.addTo(map);
        element.setAttribute("aria-expanded", "true");
        element.setAttribute("aria-controls", content.id);
      });
      element.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && popup.isOpen()) {
          event.stopPropagation();
          popup.remove();
        }
      });
      return new Marker({ element }).setLngLat(stop.point).addTo(map);
    });
    return () => {
      activePopup?.remove();
      markers.forEach((marker) => marker.remove());
    };
  }, [map, selectedStops, popupIdPrefix, language]);

  useEffect(() => {
    mapEmphasis.current = emphasizedTrip;
    mapHighlight.current = emphasizedLeg;
    applySelection.current?.();
  }, [emphasizedTrip, emphasizedLeg]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const paths = await loadPaths(
          itineraries,
          controller.signal,
          includeWalking,
        );
        if (!controller.signal.aborted) {
          setLoaded({ itineraries, includeWalking, loadPaths, paths });
          setMapError(false);
        }
      } catch {
        if (!controller.signal.aborted) setMapError(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [itineraries, includeWalking, loadPaths]);

  useEffect(() => {
    if (!map || !result?.data.features.length) return;
    const { data } = result;
    function installLayers() {
      if (map.getSource(SOURCE)) return;
      try {
        map.addSource(SOURCE, { type: "geojson", data });
        const layout = { "line-cap": "round", "line-join": "round" } as const;
        map.addLayer({
          id: OTHER,
          source: SOURCE,
          type: "line",
          slot: "top",
          layout,
          paint: {
            "line-color": ["get", "color"],
            "line-width": 3.5,
            "line-opacity": 0.6,
            "line-emissive-strength": 1,
          },
        });
        map.addLayer({
          id: OTHER_WALK,
          source: SOURCE,
          type: "line",
          slot: "top",
          layout,
          paint: {
            "line-color": "#667b92",
            "line-width": 3,
            "line-dasharray": [1, 2],
            "line-emissive-strength": 1,
          },
        });
        map.addLayer({
          id: CASING,
          source: SOURCE,
          type: "line",
          slot: "top",
          layout,
          paint: {
            "line-color": "#f8fbff",
            "line-width": 9,
            "line-emissive-strength": 1,
          },
        });
        map.addLayer({
          id: ACTIVE,
          source: SOURCE,
          type: "line",
          slot: "top",
          layout,
          paint: {
            "line-color": ["get", "color"],
            "line-width": 5,
            "line-emissive-strength": 1,
          },
        });
        map.addLayer({
          id: ACTIVE_WALK,
          source: SOURCE,
          type: "line",
          slot: "top",
          layout,
          paint: {
            "line-color": "#1559d1",
            "line-width": 4,
            "line-dasharray": [1, 2],
            "line-emissive-strength": 1,
          },
        });
        map.addLayer({
          id: HIGHLIGHT,
          source: SOURCE,
          type: "line",
          slot: "top",
          layout,
          paint: {
            "line-color": ["get", "color"],
            "line-width": 8,
            "line-emissive-strength": 1,
          },
        });
        map.addLayer({
          id: HIGHLIGHT_WALK,
          source: SOURCE,
          type: "line",
          slot: "top",
          layout,
          paint: {
            "line-color": "#1559d1",
            "line-width": 7,
            "line-dasharray": [4 / 7, 8 / 7],
            "line-emissive-strength": 1,
          },
        });
        updateSelection();
        setMapError(false);
      } catch {
        removeLayers();
        setMapError(true);
      }
    }

    function updateSelection() {
      if (!map.getLayer(ACTIVE)) return;
      const trip = mapEmphasis.current;
      const filter = (layer: string, operator: "==" | "!=", walk: boolean) =>
        map.setFilter(layer, [
          "all",
          [operator, ["get", "trip"], trip],
          ["==", ["get", "walk"], walk],
        ]);
      filter(OTHER, "!=", false);
      filter(OTHER_WALK, "!=", true);
      filter(CASING, "==", false);
      filter(ACTIVE, "==", false);
      filter(ACTIVE_WALK, "==", true);
      for (const [layer, walk] of [
        [HIGHLIGHT, false],
        [HIGHLIGHT_WALK, true],
      ] as const) {
        map.setFilter(layer, [
          "all",
          ["==", ["get", "trip"], trip],
          ["==", ["get", "legIndex"], mapHighlight.current ?? -1],
          ["==", ["get", "walk"], walk],
        ]);
      }
    }

    function removeLayers() {
      [
        HIGHLIGHT_WALK,
        HIGHLIGHT,
        ACTIVE_WALK,
        ACTIVE,
        CASING,
        OTHER_WALK,
        OTHER,
      ].forEach((id) => {
        if (map.getLayer(id)) map.removeLayer(id);
      });
      if (map.getSource(SOURCE)) map.removeSource(SOURCE);
    }

    installLayers();
    map.on("style.load", installLayers);
    applySelection.current = updateSelection;
    return () => {
      applySelection.current = undefined;
      map.off("style.load", installLayers);
      removeLayers();
    };
  }, [map, result]);

  useEffect(() => {
    onMapLeg();
    if (!map || !result?.data.features.length || selected < 0) return;
    const move = ({ point }: MapMouseEvent) => {
      const layers = [ACTIVE, ACTIVE_WALK].filter((id) => map.getLayer(id));
      if (!layers.length) return onMapLeg();
      const features = map.queryRenderedFeatures(point, { layers });
      let firstLeg: number | undefined;
      for (const { properties } of features) {
        const leg = properties?.legIndex;
        if (
          properties?.trip === selected &&
          Number.isInteger(leg) &&
          (firstLeg === undefined || leg < firstLeg)
        ) {
          firstLeg = leg;
        }
      }
      onMapLeg(firstLeg);
    };
    const leave = () => onMapLeg();
    map.on("mousemove", move);
    map.on("mouseout", leave);
    map.on("dragstart", leave);
    return () => {
      map.off("mousemove", move);
      map.off("mouseout", leave);
      map.off("dragstart", leave);
    };
  }, [map, result, selected, onMapLeg]);

  useEffect(() => {
    if (!map || !result) return;
    if (lastFit.current?.map === map && lastFit.current.result === result)
      return;
    lastFit.current = { map, result };
    const previous = suspendedInputs.current;
    suspendedInputs.current = undefined;
    if (
      previous?.itineraries === itineraries &&
      previous.includeWalking === includeWalking &&
      previous.loadPaths === loadPaths
    )
      return;
    const bounds = new LngLatBounds();
    const points = stopsByTrip.flatMap((stops) =>
      stops.map((stop) => stop.point),
    );
    result.data.features.forEach(({ geometry }) => {
      const lines =
        geometry.type === "LineString"
          ? [geometry.coordinates]
          : geometry.coordinates;
      lines.forEach((line) =>
        line.forEach(([lng, lat]) => points.push([lng, lat])),
      );
    });
    if (!points.length) return;
    points.forEach((point) => bounds.extend(point));
    const { clientWidth, clientHeight } = map.getContainer();
    const padding = Math.floor(Math.min(44, clientWidth / 6, clientHeight / 6));
    map.fitBounds(bounds, { padding, maxZoom: 16, duration: 0 });
  }, [map, result, stopsByTrip, itineraries, includeWalking, loadPaths]);

  const selectedPaths =
    result?.data.features.filter(
      (feature) => feature.properties.trip === selected,
    ) || [];
  return (
    <>
      {renderStatus({
        mapError,
        selectedPaths,
        incomplete:
          new Set(selectedPaths.map((feature) => feature.properties.legIndex))
            .size < (itineraries[selected]?.legs.length ?? 0),
      })}
    </>
  );
}
