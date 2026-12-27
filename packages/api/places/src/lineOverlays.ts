import { FeatureCollection, LineString, MultiLineString } from "geojson";
import { useEffect, useRef, useState } from "react";
import { geometryInBounds, type MapBounds } from "./mapArea";
import { PlaceSnapshot, safePlaceUrl, validPlacePoint } from "./places";

/** The display settings for each line overlay category: its label, data file and map color. */
export const LINE_OVERLAY_INFO = {
  "park-trails": {
    label: "Park trails",
    file: "park-trails.json",
    color: "#168461",
  },
  "bicycle-network": {
    label: "Bicycle network",
    file: "bicycle-network.json",
    color: "#3c7fd8",
  },
  "recommended-bike-routes": {
    label: "Recommended bike routes",
    file: "recommended-bike-routes.json",
    color: "#b77909",
  },
} as const;
/** A kind of line overlay, such as park trails or the bicycle network. */
export type LineOverlayCategory = keyof typeof LINE_OVERLAY_INFO;
/** Every line overlay category, in display order. */
export const LINE_OVERLAY_CATEGORIES = Object.keys(
  LINE_OVERLAY_INFO,
) as LineOverlayCategory[];
/** Whether each line overlay is shown by default. All are hidden. */
export const DEFAULT_LINE_OVERLAYS: Record<LineOverlayCategory, boolean> = {
  "park-trails": false,
  "bicycle-network": false,
  "recommended-bike-routes": false,
};
/** The map color of line features whose `kind` is `caution`. */
export const LINE_CAUTION_COLOR = "#d44d4d";
/**
 * The data file of a line overlay: its lines with source details.
 *
 * - `category` is the overlay the file belongs to.
 * - Each feature has a display `name`, `detail` text and a `kind`. Only recommended bike routes
 *   have `caution` features; all others are `standard`.
 */
export type LineOverlaySnapshot = FeatureCollection<
  LineString | MultiLineString,
  { name: string; kind: "standard" | "caution"; detail: string }
> &
  Pick<
    PlaceSnapshot,
    | "version"
    | "retrievedAt"
    | "source"
    | "sourceUrl"
    | "license"
    | "licenseUrl"
  > & { category: LineOverlayCategory };
/** The loading state of a line overlay, returned by {@link useLineOverlay}. */
export interface LineOverlayState {
  /** The overlay's data, or `undefined` before it has loaded. */
  snapshot?: LineOverlaySnapshot;
  /** Whether the overlay is being loaded. */
  loading: boolean;
  /** Whether the last load failed. */
  error: boolean;
  /** Loads the overlay again, bypassing the in-memory and HTTP caches. */
  retry: () => void;
}
/** The state and handlers the map's line overlay controls use. */
export interface LineOverlayControls {
  /** Whether each overlay is turned on. */
  shown: Record<LineOverlayCategory, boolean>;
  /** The loading state of each overlay. */
  sources: Record<LineOverlayCategory, LineOverlayState>;
  /** Whether the map failed to draw each overlay. */
  mapErrors: Record<LineOverlayCategory, boolean>;
  /** Called when the user turns an overlay on or off. */
  onShown: (category: LineOverlayCategory, shown: boolean) => void;
  /** Called when the user asks to load an overlay again. */
  onRetry: (category: LineOverlayCategory) => void;
}
/** Returns whether a value is a non-`null` object. */
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
/** Returns whether a value is a line of at least two Portland-area points. */
const validLine = (value: unknown) =>
  Array.isArray(value) && value.length >= 2 && value.every(validPlacePoint);
/** Returns whether a value is a valid `LineString` or non-empty `MultiLineString` geometry. */
function validGeometry(value: unknown) {
  return (
    record(value) &&
    (value.type === "LineString"
      ? validLine(value.coordinates)
      : value.type === "MultiLineString" &&
        Array.isArray(value.coordinates) &&
        value.coordinates.length > 0 &&
        value.coordinates.every(validLine))
  );
}
/**
 * Checks and returns the data file of a line overlay.
 *
 * @param value - The parsed JSON of the data file.
 * @param category - The overlay the file must belong to.
 * @returns The overlay's data, with only the known top-level fields copied.
 * @throws `Error` if the data is malformed, belongs to another overlay, has no features, or has
 * duplicate feature ids.
 */
export function parseLineOverlaySnapshot(
  value: unknown,
  category: LineOverlayCategory,
): LineOverlaySnapshot {
  if (
    !record(value) ||
    value.type !== "FeatureCollection" ||
    value.version !== 1 ||
    value.category !== category ||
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
        typeof feature.id === "string" &&
        new RegExp(`^portland:${category}:[1-9]\\d*$`).test(feature.id) &&
        record(feature.properties) &&
        typeof feature.properties.name === "string" &&
        Boolean(feature.properties.name.trim()) &&
        typeof feature.properties.detail === "string" &&
        (feature.properties.kind === "standard" ||
          (category === "recommended-bike-routes" &&
            feature.properties.kind === "caution")) &&
        validGeometry(feature.geometry),
    ) ||
    new Set(value.features.map((feature) => feature.id)).size !==
      value.features.length
  ) {
    throw new Error(`Invalid ${category} line snapshot`);
  }
  return {
    type: "FeatureCollection",
    version: 1,
    category,
    retrievedAt: value.retrievedAt,
    source: value.source,
    sourceUrl: value.sourceUrl,
    license: value.license,
    licenseUrl: value.licenseUrl,
    features: value.features as LineOverlaySnapshot["features"],
  };
}

/** A named line of a line overlay in a map area. */
export interface LineInArea {
  /** The line's name from the data, such as a street or trail name. */
  name: string;
  /**
   * Whether these are `caution` segments, which the map draws as red dashes.
   * A name with both kinds of segment in the area is listed once for each.
   */
  caution: boolean;
}
/**
 * Returns the named lines of a line overlay that cross a map area, once for
 * each name and kind, in data order.
 */
export function linesInArea(
  snapshot: LineOverlaySnapshot,
  bounds: MapBounds,
): LineInArea[] {
  const lines = new Map<string, LineInArea>();
  for (const { properties, geometry } of snapshot.features) {
    const caution = properties.kind === "caution";
    const key = `${caution}:${properties.name}`;
    if (!lines.has(key) && geometryInBounds(geometry, bounds))
      lines.set(key, { name: properties.name, caution });
  }
  return [...lines.values()];
}

/** The loaded data of each line overlay, shared between components. */
const cache = new Map<LineOverlayCategory, LineOverlaySnapshot>();
/**
 * Returns the data of a line overlay, fetching it from `/data/places/` when the overlay is enabled.
 *
 * Loaded data is kept in memory and reused. Calling `retry` fetches the file again, bypassing the
 * in-memory and HTTP caches until a load succeeds.
 *
 * @param category - The overlay to load.
 * @param enabled - Whether the overlay is turned on. Turning it off keeps the last loaded state.
 */
export function useLineOverlay(
  category: LineOverlayCategory,
  enabled: boolean,
): LineOverlayState {
  const [state, setState] = useState<Omit<LineOverlayState, "retry">>({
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
      const cached = cache.get(category);
      if (cached && !refresh) return cached;
      const base = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
      const response = await fetch(
        `${base}/data/places/${LINE_OVERLAY_INFO[category].file}`,
        {
          signal: controller.signal,
          ...(refresh ? { cache: "reload" as const } : {}),
        },
      );
      if (!response.ok)
        throw new Error(`Could not load ${LINE_OVERLAY_INFO[category].label}`);
      return parseLineOverlaySnapshot(await response.json(), category);
    }
    load()
      .then((snapshot) => {
        if (!controller.signal.aborted) {
          loadedAttempt.current = attempt;
          cache.set(category, snapshot);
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
  }, [category, enabled, attempt]);
  return { ...state, retry: () => setAttempt((value) => value + 1) };
}
