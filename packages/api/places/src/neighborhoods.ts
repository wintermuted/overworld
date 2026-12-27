import { FeatureCollection, MultiPolygon, Polygon } from "geojson";
import { useEffect, useRef, useState } from "react";
import { geometryInBounds, type MapBounds } from "./mapArea";
import { PlaceSnapshot, safePlaceUrl, validPlacePoint } from "./places";

/**
 * The Portland neighborhoods data file: neighborhood boundaries with source details.
 *
 * Each feature has a display `name`, an `areaId` that also forms its id
 * (`portland:neighborhood:<areaId>`), and `shared`, which is whether the area is shared by more
 * than one neighborhood association.
 */
export type NeighborhoodSnapshot = FeatureCollection<
  Polygon | MultiPolygon,
  { name: string; shared: boolean; areaId: number }
> &
  Pick<
    PlaceSnapshot,
    | "version"
    | "retrievedAt"
    | "source"
    | "sourceUrl"
    | "license"
    | "licenseUrl"
  >;
/** The loading state of the neighborhoods layer, returned by {@link useNeighborhoods}. */
export interface NeighborhoodState {
  /** The neighborhoods data, or `undefined` before it has loaded. */
  snapshot?: NeighborhoodSnapshot;
  /** Whether the data is being loaded. */
  loading: boolean;
  /** Whether the last load failed. */
  error: boolean;
}

/** Returns whether a value is a non-`null` object. */
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
/** Returns whether a value is a non-empty array of closed rings of Portland-area points. */
function validPolygon(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (ring) =>
        Array.isArray(ring) &&
        ring.length >= 4 &&
        ring.every(validPlacePoint) &&
        ring[0][0] === ring[ring.length - 1][0] &&
        ring[0][1] === ring[ring.length - 1][1],
    )
  );
}
/** Returns whether a value is a valid `Polygon` or non-empty `MultiPolygon` geometry. */
function validGeometry(value: unknown): boolean {
  return (
    record(value) &&
    (value.type === "Polygon"
      ? validPolygon(value.coordinates)
      : value.type === "MultiPolygon" &&
        Array.isArray(value.coordinates) &&
        value.coordinates.length > 0 &&
        value.coordinates.every(validPolygon))
  );
}
/**
 * Checks and returns the Portland neighborhoods data file.
 *
 * @param value - The parsed JSON of the data file.
 * @returns The neighborhoods data, with only the known top-level fields copied.
 * @throws `Error` if the data is malformed, has no features, or has duplicate feature ids.
 */
export function parseNeighborhoodSnapshot(
  value: unknown,
): NeighborhoodSnapshot {
  if (
    !record(value) ||
    value.type !== "FeatureCollection" ||
    value.version !== 1 ||
    typeof value.retrievedAt !== "string" ||
    !Number.isFinite(Date.parse(value.retrievedAt)) ||
    typeof value.source !== "string" ||
    !safePlaceUrl(value.sourceUrl) ||
    typeof value.license !== "string" ||
    !safePlaceUrl(value.licenseUrl) ||
    !Array.isArray(value.features) ||
    !value.features.length ||
    !value.features.every(
      (feature) =>
        record(feature) &&
        feature.type === "Feature" &&
        record(feature.properties) &&
        typeof feature.properties.name === "string" &&
        feature.properties.name.trim() &&
        Number.isInteger(feature.properties.areaId) &&
        Number(feature.properties.areaId) >= 0 &&
        feature.id === `portland:neighborhood:${feature.properties.areaId}` &&
        typeof feature.properties.shared === "boolean" &&
        validGeometry(feature.geometry),
    ) ||
    new Set(value.features.map((feature) => feature.id)).size !==
      value.features.length
  ) {
    throw new Error("Invalid Portland neighborhood snapshot");
  }
  return {
    type: "FeatureCollection",
    version: 1,
    retrievedAt: value.retrievedAt,
    source: value.source,
    sourceUrl: value.sourceUrl,
    license: value.license,
    licenseUrl: value.licenseUrl,
    features: value.features as NeighborhoodSnapshot["features"],
  };
}

/**
 * Returns the names of the neighborhoods whose boundaries overlap a map area,
 * each once, in data order.
 */
export function neighborhoodNamesInArea(
  snapshot: NeighborhoodSnapshot,
  bounds: MapBounds,
): string[] {
  return [
    ...new Set(
      snapshot.features
        .filter((feature) => geometryInBounds(feature.geometry, bounds))
        .map((feature) => feature.properties.name),
    ),
  ];
}

/** The loaded neighborhoods data, shared between components. */
let cache: NeighborhoodSnapshot | undefined;
/**
 * Returns the Portland neighborhoods data, fetching `/data/places/neighborhoods.json` when enabled.
 *
 * Loaded data is kept in memory and reused. Calling `retry` fetches the file again, bypassing the
 * in-memory and HTTP caches until a load succeeds.
 *
 * @param enabled - Whether the neighborhoods layer is turned on. Turning it off keeps the last
 * loaded state.
 * @returns The loading state, with a `retry` function that loads the data again.
 */
export function useNeighborhoods(enabled: boolean) {
  const [state, setState] = useState<NeighborhoodState>({
    loading: false,
    error: false,
  });
  const [attempt, setAttempt] = useState(0);
  const loadedAttempt = useRef(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const refresh = attempt !== loadedAttempt.current;
    setState((previous) => ({ ...previous, loading: true, error: false }));
    async function load() {
      if (cache && !refresh) return cache;
      const base = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
      const response = await fetch(`${base}/data/places/neighborhoods.json`, {
        signal: controller.signal,
        ...(refresh ? { cache: "reload" as const } : {}),
      });
      if (!response.ok)
        throw new Error("Could not load Portland neighborhoods");
      return parseNeighborhoodSnapshot(await response.json());
    }
    load()
      .then((snapshot) => {
        if (!controller.signal.aborted) {
          loadedAttempt.current = attempt;
          cache = snapshot;
          setState({ snapshot, loading: false, error: false });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setState((previous) => ({
            ...previous,
            loading: false,
            error: true,
          }));
      });
    return () => controller.abort();
  }, [enabled, attempt]);
  return { ...state, retry: () => setAttempt((value) => value + 1) };
}
