import mapboxgl, { Map } from "mapbox-gl";
import type { NearbyRouteDirections } from "@overworld/maps/transit";
import { Feature, LineString } from "geojson";
import { useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Location } from "../../../api/trimet/interfaces/types";
import { setCurrentLocationMarker } from "../util/mapbox/currentLocation";
import { showNearbyRouteLines } from "../util/mapbox/routeLines";
import {
  highlightNearbyStop,
  removeCurrentLocationMarkers,
  removeStopLocationLayers,
  setNearbyStops,
} from "../util/mapbox/stopLocationMarker.util";
import {
  DirectionsSelection,
  highlightDirectionsStop,
  showDirectionsSelection,
} from "../util/mapbox/directionsSelection";
import { highlightRouteInfoStop } from "../util/mapbox/routeInfo";
import { showWalkingRoute } from "../util/mapbox/walkingRoute";
import type { NearbySearchMode } from "./useNearbyLocation";

/** The state that decides which nearby layers the map shows. */
export interface NearbyMapLayersState {
  /** A ref to the nearby map. */
  mapRef: { current: Map | null };
  /** Whether the map has finished loading. */
  isMapLoaded: boolean;
  /** The nearby stops data, used to redraw the stop markers when it changes. */
  nearbyStops: unknown;
  /** The nearby routes data, used to redraw the stop markers when it changes. */
  nearbyRoutes: unknown;
  /** The nearby route ids, or `undefined` until the routes load. */
  nearbyRouteIds: NearbyRouteDirections | undefined;
  /** The nearby stop locations, or `undefined` until the stops load. */
  stopLocations: Parameters<typeof setNearbyStops>[1] | undefined;
  /** The search point, or `undefined` before one is known. */
  userLocation: Location | undefined;
  /** Called when the user drags the dropped pin to a new point. */
  setUserLocation: (location: Location) => void;
  /** What the search point is. */
  searchMode: NearbySearchMode;
  /** The search radius, in feet. */
  radiusSize: number;
  /** Whether the launcher is shown. */
  isLanding: boolean;
  /** Whether the trip planner is shown. */
  isPlanner: boolean;
  /** Whether the places view is shown. */
  isPlaces: boolean;
  /** Whether the user is choosing a stop for directions. */
  isChoosingDirectionStop: boolean;
  /** Whether a directions view is shown. */
  isDirections: boolean;
  /** Whether a single route's details are shown on the map. */
  isRouteInfo: boolean;
  /** The followed vehicle, or `undefined` when no vehicle is followed. */
  following: unknown;
}

/**
 * Keeps the nearby stop markers, route lines, current location marker and
 * draggable pin on the map in step with the nearby view.
 *
 * @returns Called when a stop marker is clicked; opens that stop's page.
 */
export function useNearbyMapLayers({
  mapRef,
  isMapLoaded,
  nearbyStops,
  nearbyRoutes,
  nearbyRouteIds,
  stopLocations,
  userLocation,
  setUserLocation,
  searchMode,
  radiusSize,
  isLanding,
  isPlanner,
  isPlaces,
  isChoosingDirectionStop,
  isDirections,
  isRouteInfo,
  following,
}: NearbyMapLayersState) {
  const navigate = useNavigate();
  const lng = userLocation?.coords?.longitude;
  const lat = userLocation?.coords?.latitude;
  const hideNearbyStopsForFollow = Boolean(following) && !isRouteInfo;

  function handleStopMarkerClick(data: any) {
    console.log("handle stop marker click", data);
    navigate(`/nearby/stops/${data.properties.locid}`);
  }

  useEffect(() => {
    if (!isMapLoaded || !mapRef.current) return;
    removeStopLocationLayers(mapRef.current);
    if (
      !isLanding &&
      !isPlanner &&
      !isPlaces &&
      !isChoosingDirectionStop &&
      !hideNearbyStopsForFollow &&
      stopLocations &&
      nearbyRouteIds
    ) {
      setNearbyStops(
        mapRef.current,
        stopLocations,
        Object.keys(nearbyRouteIds),
        handleStopMarkerClick,
      );
    }
  }, [
    isMapLoaded,
    nearbyStops,
    nearbyRoutes,
    isLanding,
    isPlanner,
    isPlaces,
    isChoosingDirectionStop,
    hideNearbyStopsForFollow,
  ]);

  useEffect(() => {
    if (
      !isMapLoaded ||
      !mapRef.current ||
      !nearbyRouteIds ||
      isLanding ||
      isPlanner ||
      isPlaces ||
      isDirections ||
      isRouteInfo ||
      following
    )
      return;
    return showNearbyRouteLines(mapRef.current, nearbyRouteIds);
  }, [
    isMapLoaded,
    nearbyRouteIds,
    isLanding,
    isPlanner,
    isPlaces,
    isDirections,
    isRouteInfo,
    following,
  ]);

  useEffect(() => {
    if (!isMapLoaded || !mapRef.current) return;
    removeCurrentLocationMarkers(mapRef.current);
    if (!isLanding && !isPlanner && !isPlaces && !following && userLocation) {
      setCurrentLocationMarker(mapRef.current, lng, lat, radiusSize);
    }
  }, [
    isMapLoaded,
    userLocation,
    radiusSize,
    isLanding,
    isPlanner,
    isPlaces,
    following,
  ]);

  useEffect(() => {
    if (
      !isMapLoaded ||
      !mapRef.current ||
      isLanding ||
      isPlanner ||
      isPlaces ||
      following ||
      !userLocation ||
      searchMode !== "pin"
    )
      return;
    const marker = new mapboxgl.Marker({ draggable: true })
      .setLngLat([lng, lat])
      .addTo(mapRef.current);
    const onDragEnd = () => {
      const point = marker.getLngLat();
      setUserLocation({
        coords: { longitude: point.lng, latitude: point.lat },
      });
    };
    marker.on("dragend", onDragEnd);
    return () => {
      marker.off("dragend", onDragEnd);
      marker.remove();
    };
  }, [
    isMapLoaded,
    userLocation,
    searchMode,
    isLanding,
    isPlanner,
    isPlaces,
    following,
  ]);

  return handleStopMarkerClick;
}

/**
 * Returns stable callbacks that the nearby views use to draw on the map.
 *
 * @param mapRef - A ref to the nearby map.
 * @returns
 * - `handleDirectionsSelection`: shows the chosen directions on the map.
 * - `handleDirectionsStopHighlighted`: highlights a directions stop, or
 *   clears the highlight when no stop id is given.
 * - `handleNearbyStopHighlighted`: highlights a nearby stop, or clears it.
 * - `handleWalkingRouteChanged`: shows a walking route.
 * - `handleRouteInfoStopHighlighted`: highlights a stop on the shown route,
 *   or clears it.
 */
export function useNearbyMapHandlers(mapRef: { current: Map | null }) {
  const handleDirectionsSelection = useCallback(
    (selection: DirectionsSelection, onError: () => void) =>
      showDirectionsSelection(mapRef.current, selection, onError),
    [],
  );
  const handleDirectionsStopHighlighted = useCallback(
    (stopId?: number) => highlightDirectionsStop(mapRef.current, stopId),
    [],
  );
  const handleNearbyStopHighlighted = useCallback(
    (stopId?: number) => highlightNearbyStop(mapRef.current, stopId),
    [],
  );
  const handleWalkingRouteChanged = useCallback(
    (feature: Feature<LineString>) => showWalkingRoute(mapRef.current, feature),
    [],
  );
  const handleRouteInfoStopHighlighted = useCallback(
    (stopId?: number) => highlightRouteInfoStop(mapRef.current, stopId),
    [],
  );
  return {
    handleDirectionsSelection,
    handleDirectionsStopHighlighted,
    handleNearbyStopHighlighted,
    handleWalkingRouteChanged,
    handleRouteInfoStopHighlighted,
  };
}
