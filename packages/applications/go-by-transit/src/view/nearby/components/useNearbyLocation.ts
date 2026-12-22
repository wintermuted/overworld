import { Dictionary } from "lodash";
import { Map } from "mapbox-gl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { processRoutes } from "@overworld/trimet-client";
import getCurrentPosition from "../../../api/geolocation/getCurrentPosition";
import {
  Location,
  StopData,
  TrimetRoute,
} from "../../../api/trimet/interfaces/types";
import { getNearbyStops } from "../../../api/trimet/stops";
import { SERVICE_AREA_CENTER, SERVICE_AREA_ZOOM } from "./nearbyViewSettings";

/**
 * What the nearby search is centered on.
 *
 * - `none`: nothing has been searched yet.
 * - `device`: the user's current location.
 * - `area`: the map center.
 * - `pin`: a pin the user dropped.
 * - `place`: a stop or place the user chose by name.
 */
export type NearbySearchMode = "none" | "device" | "area" | "pin" | "place";

/** A named point the user chose to search around. */
export interface NearbySearchPoint {
  /** The stop's or place's name, from the data. */
  name: string;
  /** The point, as `[longitude, latitude]`. */
  coordinates: readonly [number, number];
}

/**
 * Returns the name of the stop closest to a point, or `undefined` when there
 * are no stops or no point.
 */
export function nearestStopName(
  stops: StopData | undefined,
  point: Location | undefined,
): string | undefined {
  if (!stops?.location.length || !point) return undefined;
  const { longitude, latitude } = point.coords;
  // Degrees of longitude are shorter away from the equator.
  const scale = Math.cos((latitude * Math.PI) / 180);
  let nearest: { name: string; distance: number } | undefined;
  for (const stop of stops.location) {
    const distance =
      ((stop.lng - longitude) * scale) ** 2 + (stop.lat - latitude) ** 2;
    if (!nearest || distance < nearest.distance)
      nearest = { name: stop.desc, distance };
  }
  return nearest?.name;
}

/**
 * Tracks where the nearby search is centered: the user's device location,
 * the map center, a dropped pin or a stop or place the user chose by name.
 *
 * Looks up the device location once on mount, and flies the map to it when
 * `canCenterOnDevice` is true.
 *
 * @param mapRef - A ref to the nearby map.
 * @param nearbyZoomRef - A ref to the zoom level used when centering on a
 *   search point.
 * @param canCenterOnDevice - Whether the current view centers the map on the
 *   device location when it is found.
 * @returns
 * - `userLocation`: the search point, or `undefined` before one is known.
 * - `setUserLocation`: moves the search point, such as when a pin is dragged.
 * - `searchMode`: what the search point is.
 * - `searchPointName`: the name of the chosen stop or place in `place` mode.
 * - `locationError`: whether the last device location lookup failed.
 * - `isLocating`: whether a device location lookup is running.
 * - `locate`: looks up the device location again and flies the map to it.
 *   Pass `true` to reuse the lookup started on mount without moving the map.
 * - `searchMapCenter`: searches around the map center as an area or a pin.
 * - `searchAround`: searches around a named stop or place and flies the map
 *   to it.
 */
export function useNearbyLocation(
  mapRef: { current: Map | null },
  nearbyZoomRef: { current: number },
  canCenterOnDevice: boolean,
) {
  const canCenterOnDeviceRef = useRef(canCenterOnDevice);
  canCenterOnDeviceRef.current = canCenterOnDevice;
  const [userLocation, setUserLocation] = useState<Location>(undefined);
  const [searchMode, setSearchMode] = useState<NearbySearchMode>("none");
  const [searchPointName, setSearchPointName] = useState<string>();
  const [locationError, setLocationError] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const locationRequestRef = useRef(0);
  const initialLocationRequest = useRef<Promise<Location>>(undefined);

  const locate = useCallback(async (background = false) => {
    const request = ++locationRequestRef.current;
    setIsLocating(true);
    setLocationError(false);
    try {
      const position = await (background
        ? (initialLocationRequest.current ??
          (initialLocationRequest.current = getCurrentPosition()))
        : getCurrentPosition());
      if (request !== locationRequestRef.current) return;
      setUserLocation(position);
      setSearchMode("device");
      if (!background && !canCenterOnDeviceRef.current)
        mapRef.current?.flyTo({
          center: [position.coords.longitude, position.coords.latitude],
          zoom: nearbyZoomRef.current,
          essential: true,
        });
    } catch {
      if (request !== locationRequestRef.current) return;
      setLocationError(true);
    } finally {
      if (request === locationRequestRef.current) setIsLocating(false);
    }
  }, []);

  useEffect(() => {
    void locate(true);
    return () => {
      locationRequestRef.current += 1;
    };
  }, [locate]);

  useEffect(() => {
    if (!canCenterOnDevice || !userLocation || searchMode !== "device") return;
    mapRef.current?.flyTo({
      center: [userLocation.coords.longitude, userLocation.coords.latitude],
      zoom: nearbyZoomRef.current,
      essential: true,
    });
  }, [canCenterOnDevice, userLocation, searchMode]);

  function searchMapCenter(mode: "area" | "pin") {
    if (!mapRef.current) return;
    const center = mapRef.current.getCenter();
    locationRequestRef.current += 1;
    setIsLocating(false);
    setLocationError(false);
    setSearchMode(mode);
    setUserLocation({
      coords: { longitude: center.lng, latitude: center.lat },
    });
  }

  function searchAround({ name, coordinates }: NearbySearchPoint) {
    const [longitude, latitude] = coordinates;
    locationRequestRef.current += 1;
    setIsLocating(false);
    setLocationError(false);
    setSearchMode("place");
    setSearchPointName(name);
    setUserLocation({ coords: { longitude, latitude } });
    mapRef.current?.flyTo({
      center: [longitude, latitude],
      zoom: nearbyZoomRef.current,
      essential: true,
    });
  }

  return {
    userLocation,
    setUserLocation,
    searchMode,
    searchPointName: searchMode === "place" ? searchPointName : undefined,
    locationError,
    isLocating,
    locate,
    searchMapCenter,
    searchAround,
  };
}

/**
 * Loads the stops and routes within `radiusSize` feet of `userLocation`.
 *
 * Skips loading on the launcher, planner and places views and for stop pages
 * opened from home, and clears the results and recenters the map on the
 * service area when the user returns to the launcher.
 *
 * @param mapRef - A ref to the nearby map.
 * @param userLocation - The search point, or `undefined` before one is known.
 * @param radiusSize - The search radius, in feet.
 * @param view - Which nearby view is shown.
 * @returns
 * - `nearbyStops`: the nearby stops, or `undefined` until loaded.
 * - `nearbyRoutes`: the nearby routes grouped by route, or `undefined` until
 *   loaded.
 * - `nearestStop`: the name of the loaded stop closest to `userLocation`, or
 *   `undefined` until stops load.
 * - `nearbyDataError`: whether the last lookup failed.
 * - `isNearbyDataLoading`: whether a lookup is running.
 * - `retry`: runs the lookup again.
 */
export function useNearbyStopsData(
  mapRef: { current: Map | null },
  userLocation: Location | undefined,
  radiusSize: number,
  {
    isLanding,
    isPlanner,
    isPlaces,
    fromHome,
  }: {
    isLanding: boolean;
    isPlanner: boolean;
    isPlaces: boolean;
    fromHome: boolean;
  },
) {
  const wasLanding = useRef(isLanding);
  const [nearbyStops, setNearbyStopData] = useState<StopData>(undefined);
  const [nearbyRoutes, setNearbyRoutesData] =
    useState<Dictionary<TrimetRoute[]>>(undefined);
  const [retryCount, setRetryCount] = useState(0);
  const [nearbyDataError, setNearbyDataError] = useState(false);
  const [isNearbyDataLoading, setIsNearbyDataLoading] = useState(false);

  useEffect(() => {
    const returningToLanding = isLanding && !wasLanding.current;
    wasLanding.current = isLanding;
    if (!returningToLanding) return;

    setNearbyStopData(undefined);
    setNearbyRoutesData(undefined);
    setNearbyDataError(false);
    setIsNearbyDataLoading(false);
    mapRef.current?.flyTo({
      center: SERVICE_AREA_CENTER,
      zoom: SERVICE_AREA_ZOOM,
      bearing: 0,
      pitch: 0,
    });
  }, [isLanding]);

  useEffect(() => {
    if (!userLocation || isLanding || isPlanner || isPlaces || fromHome) return;
    setNearbyDataError(false);
    setIsNearbyDataLoading(true);
    setNearbyStopData(undefined);
    setNearbyRoutesData(undefined);
    let active = true;
    getNearbyStops(userLocation, radiusSize)
      .then((stopData: StopData) => {
        if (!active) return;
        if (!stopData || "error" in stopData)
          throw new Error("Nearby stop lookup failed.");
        const normalized = { ...stopData, location: stopData.location ?? [] };
        setNearbyStopData(normalized);
        setNearbyRoutesData(processRoutes(normalized));
        setIsNearbyDataLoading(false);
      })
      .catch(() => {
        if (active) {
          setNearbyDataError(true);
          setIsNearbyDataLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [
    userLocation,
    radiusSize,
    retryCount,
    isLanding,
    isPlanner,
    isPlaces,
    fromHome,
  ]);

  const nearestStop = useMemo(
    () => nearestStopName(nearbyStops, userLocation),
    [nearbyStops, userLocation],
  );

  return {
    nearbyStops,
    nearbyRoutes,
    nearestStop,
    nearbyDataError,
    isNearbyDataLoading,
    retry: () => setRetryCount((value) => value + 1),
  };
}
