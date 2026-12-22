import { FeatureCollection, Point, Polygon, MultiPolygon } from "geojson";
import { useEffect, useRef, useState } from "react";
import { geometryInBounds, type MapBounds } from "./mapArea";
import { PlaceSnapshot, safePlaceUrl, validPlacePoint } from "./places";

export type { MapBounds } from "./mapArea";

/**
 * The display settings for each context overlay category: its label, map color and the lowest
 * map zoom level at which its features are loaded.
 */
export const CONTEXT_OVERLAY_INFO = {
  "street-trees": { label: "Street trees", color: "#23834b", minZoom: 14 },
  sidewalks: { label: "Sidewalks", color: "#247d98", minZoom: 14 },
  crossings: { label: "PedPDX crossings", color: "#684da8", minZoom: 13 },
  "crossing-deficiencies": {
    label: "Crossing deficiencies",
    color: "#ad541a",
    minZoom: 0,
  },
} as const;
/** A kind of context overlay, such as street trees or sidewalks. */
export type ContextCategory = keyof typeof CONTEXT_OVERLAY_INFO;
/** Every context overlay category, in display order. */
export const CONTEXT_CATEGORIES = Object.keys(
  CONTEXT_OVERLAY_INFO,
) as ContextCategory[];
/** Whether each context overlay is shown by default. All are hidden. */
export const DEFAULT_CONTEXT_OVERLAYS: Record<ContextCategory, boolean> = {
  "street-trees": false,
  sidewalks: false,
  crossings: false,
  "crossing-deficiencies": false,
};
/** One tile of a context overlay, stored as its own JSON file. */
interface ContextTile {
  /** The tile's file name under `/data/places/`, such as `sidewalks-3-4-0123456789ab.json`. */
  file: string;
  /** The area that contains every feature in the tile. */
  bounds: MapBounds;
  /** The number of features in the tile. */
  count: number;
}
/** The index file of a context overlay, which lists its tiles and source details. */
export interface ContextIndex extends Pick<
  PlaceSnapshot,
  | "version"
  | "retrievedAt"
  | "source"
  | "sourceUrl"
  | "license"
  | "licenseUrl"
  | "coverage"
> {
  /** The overlay the index belongs to. */
  category: ContextCategory;
  /** The total number of features across all tiles. */
  count: number;
  /** The overlay's tiles, each with a unique file name. */
  tiles: ContextTile[];
}
/** The features of a context overlay, each with a display name and detail text. */
export type ContextFeatures = FeatureCollection<
  Point | Polygon | MultiPolygon,
  { name: string; detail: string }
>;
/**
 * The loaded features of a context overlay, combined from the tiles that cover the map area.
 *
 * `category` is the overlay the features belong to.
 */
export type ContextSnapshot = ContextFeatures & { category: ContextCategory };
/** The loading state of a context overlay, returned by {@link useContextOverlay}. */
export interface ContextState {
  /** The overlay's index, or `undefined` before it has loaded. */
  index?: ContextIndex;
  /** The features in the current map area, or `undefined` before any have loaded. */
  snapshot?: ContextSnapshot;
  /** Whether the index or tiles are being loaded. */
  loading: boolean;
  /** Whether the last load failed. */
  error: boolean;
  /** Whether the map is zoomed out too far for the overlay's features to be loaded. */
  zoomRequired: boolean;
  /** Loads the overlay again, bypassing the in-memory and HTTP caches. */
  retry: () => void;
}
/** The state and handlers the map's context overlay controls use. */
export interface ContextControls {
  /** Whether each overlay is turned on. */
  shown: Record<ContextCategory, boolean>;
  /** The loading state of each overlay. */
  sources: Record<ContextCategory, ContextState>;
  /** Whether the map failed to draw each overlay. */
  mapErrors: Record<ContextCategory, boolean>;
  /** Called when the user turns an overlay on or off. */
  onShown: (category: ContextCategory, shown: boolean) => void;
  /** Called when the user asks to load an overlay again. */
  onRetry: (category: ContextCategory) => void;
}
/** Returns whether a value is a non-`null` object. */
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
/** Returns whether a value is a {@link MapBounds} with both corners inside the Portland area. */
const validBounds = (value: unknown): value is MapBounds =>
  Array.isArray(value) &&
  value.length === 4 &&
  validPlacePoint(value.slice(0, 2)) &&
  validPlacePoint(value.slice(2)) &&
  value[0] <= value[2] &&
  value[1] <= value[3];
/** Returns whether a value is a closed polygon ring of at least four Portland-area points. */
const validRing = (value: unknown) =>
  Array.isArray(value) &&
  value.length >= 4 &&
  value.every(validPlacePoint) &&
  value[0].every(
    (coordinate: number, i: number) =>
      coordinate === value[value.length - 1][i],
  );
/** Returns whether a value is a non-empty array of valid polygon rings. */
const validPolygon = (value: unknown) =>
  Array.isArray(value) && value.length > 0 && value.every(validRing);
/**
 * Returns whether a value is a valid geometry for a context overlay.
 *
 * Sidewalks must be polygons or multipolygons; every other overlay must be points.
 */
function validGeometry(
  value: unknown,
  category: ContextCategory,
): value is Point | Polygon | MultiPolygon {
  if (!record(value)) return false;
  return category === "sidewalks"
    ? value.type === "Polygon"
      ? validPolygon(value.coordinates)
      : value.type === "MultiPolygon" &&
        Array.isArray(value.coordinates) &&
        value.coordinates.length > 0 &&
        value.coordinates.every(validPolygon)
    : value.type === "Point" && validPlacePoint(value.coordinates);
}
/**
 * Checks and returns the index file of a context overlay.
 *
 * @param value - The parsed JSON of the index file.
 * @param category - The overlay the index must belong to.
 * @returns The index, with only the known fields copied.
 * @throws `Error` if the index is malformed, belongs to another overlay, or its tile counts don't
 * add up to its total.
 */
export function parseContextIndex(
  value: unknown,
  category: ContextCategory,
): ContextIndex {
  if (
    !record(value) ||
    value.version !== 1 ||
    value.category !== category ||
    typeof value.retrievedAt !== "string" ||
    !Number.isFinite(Date.parse(value.retrievedAt)) ||
    typeof value.source !== "string" ||
    !safePlaceUrl(value.sourceUrl) ||
    typeof value.license !== "string" ||
    !safePlaceUrl(value.licenseUrl) ||
    typeof value.coverage !== "string" ||
    !Number.isInteger(value.count) ||
    Number(value.count) <= 0 ||
    !Array.isArray(value.tiles) ||
    !value.tiles.length ||
    !value.tiles.every(
      (tile) =>
        record(tile) &&
        typeof tile.file === "string" &&
        new RegExp(`^${category}-\\d+-\\d+-[a-f0-9]{12}\\.json$`).test(
          tile.file,
        ) &&
        validBounds(tile.bounds) &&
        Number.isInteger(tile.count) &&
        Number(tile.count) > 0,
    ) ||
    value.tiles.reduce((sum, tile) => sum + tile.count, 0) !== value.count ||
    new Set(value.tiles.map((tile) => tile.file)).size !== value.tiles.length
  )
    throw new Error(`Invalid ${category} index`);
  return {
    version: 1,
    category,
    retrievedAt: value.retrievedAt,
    source: value.source,
    sourceUrl: value.sourceUrl,
    license: value.license,
    licenseUrl: value.licenseUrl,
    coverage: value.coverage,
    count: Number(value.count),
    tiles: value.tiles as ContextTile[],
  };
}
/**
 * Checks and returns the features in one tile of a context overlay.
 *
 * @param value - The parsed JSON of the tile file.
 * @param category - The overlay the tile belongs to.
 * @param tile - The tile's entry in the overlay's index.
 * @returns The tile's features.
 * @throws `Error` if the tile is malformed, its feature count doesn't match `tile.count`, it has
 * duplicate feature ids, or any feature lies outside `tile.bounds`.
 */
export function parseContextTile(
  value: unknown,
  category: ContextCategory,
  tile: ContextTile,
): ContextFeatures {
  if (
    !record(value) ||
    value.type !== "FeatureCollection" ||
    !Array.isArray(value.features) ||
    value.features.length !== tile.count ||
    !value.features.every((feature) => {
      if (
        !record(feature) ||
        feature.type !== "Feature" ||
        typeof feature.id !== "string" ||
        !new RegExp(`^portland:${category}:[1-9]\\d*$`).test(feature.id) ||
        !record(feature.properties) ||
        typeof feature.properties.name !== "string" ||
        !feature.properties.name.trim() ||
        typeof feature.properties.detail !== "string" ||
        !record(feature.geometry)
      )
        return false;
      const g = feature.geometry;
      if (!validGeometry(g, category)) return false;
      const points: number[][] =
        g.type === "Point"
          ? [g.coordinates]
          : g.type === "Polygon"
            ? g.coordinates.flat()
            : g.coordinates.flat(2);
      return points.every(
        ([lng, lat]) =>
          lng >= tile.bounds[0] &&
          lng <= tile.bounds[2] &&
          lat >= tile.bounds[1] &&
          lat <= tile.bounds[3],
      );
    }) ||
    new Set(value.features.map((feature) => feature.id)).size !==
      value.features.length
  ) {
    throw new Error(`Invalid ${category} tile`);
  }
  return {
    type: "FeatureCollection",
    features: value.features as ContextFeatures["features"],
  };
}
/** Returns whether a tile's bounds overlap a map area, including areas that only touch it. */
export const contextTileIntersects = (tile: ContextTile, bounds: MapBounds) =>
  tile.bounds[0] <= bounds[2] &&
  tile.bounds[2] >= bounds[0] &&
  tile.bounds[1] <= bounds[3] &&
  tile.bounds[3] >= bounds[1];
/**
 * Returns the features of a context overlay that are inside a map area. A
 * loaded snapshot also has features from the parts of its tiles outside the
 * area, which this leaves out.
 */
export function contextFeaturesInArea(
  snapshot: ContextSnapshot,
  bounds: MapBounds,
): ContextFeatures["features"] {
  return snapshot.features.filter((feature) =>
    geometryInBounds(feature.geometry, bounds),
  );
}
/** The loaded index of each context overlay. */
const indexes = new Map<ContextCategory, ContextIndex>();
/** The most recently used context tiles, by file name. Holds at most 32 tiles. */
const tiles = new Map<string, ContextFeatures>();
/**
 * Fetches a JSON file from the app's `/data/places/` folder.
 *
 * @param file - The file name inside `/data/places/`.
 * @param signal - Aborts the request.
 * @param refresh - Whether to bypass the browser's HTTP cache.
 * @returns The parsed JSON, unchecked.
 * @throws `Error` if the response status is not OK.
 */
async function loadJson(
  file: string,
  signal: AbortSignal,
  refresh: boolean,
): Promise<unknown> {
  const base = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
  const response = await fetch(`${base}/data/places/${file}`, {
    signal,
    ...(refresh ? { cache: "reload" as const } : {}),
  });
  if (!response.ok) throw new Error(`Could not load ${file}`);
  return response.json();
}
/**
 * Returns the features of a context overlay in the current map area, loading them as the map moves.
 *
 * Fetches the overlay's index and the tiles that overlap `bounds`. Indexes and up to 32 tiles are
 * kept in memory and shared between components. Nothing is fetched while the overlay is disabled,
 * and the loaded features are cleared while `bounds` is `undefined` or the map is zoomed out past
 * the overlay's `minZoom`. Calling `retry`
 * fetches everything again, bypassing both the in-memory and HTTP caches.
 *
 * @param category - The overlay to load.
 * @param enabled - Whether the overlay is turned on. Turning it off keeps the last loaded state.
 * @param bounds - The visible map area. Pass a stable array, because a new array starts a new load.
 * @param zoom - The map's zoom level. Defaults to `0`.
 */
export function useContextOverlay(
  category: ContextCategory,
  enabled: boolean,
  bounds?: MapBounds,
  zoom = 0,
): ContextState {
  const [state, setState] = useState<
    Omit<ContextState, "retry" | "zoomRequired">
  >({ loading: false, error: false });
  const [attempt, setAttempt] = useState(0);
  const lastAttempt = useRef(0);
  const zoomRequired = zoom < CONTEXT_OVERLAY_INFO[category].minZoom;
  useEffect(() => {
    if (!enabled) return;
    if (zoomRequired || !bounds) {
      setState((previous) => ({
        index: previous.index,
        loading: false,
        error: false,
      }));
      return;
    }
    const controller = new AbortController();
    const area = bounds;
    const refresh = attempt !== lastAttempt.current;
    lastAttempt.current = attempt;
    setState((previous) => ({ ...previous, loading: true, error: false }));
    async function load() {
      const index =
        (!refresh && indexes.get(category)) ||
        parseContextIndex(
          await loadJson(`${category}.json`, controller.signal, refresh),
          category,
        );
      const wanted = index.tiles.filter((tile) =>
        contextTileIntersects(tile, area),
      );
      const loaded = await Promise.all(
        wanted.map(async (tile) => {
          const cached = !refresh && tiles.get(tile.file);
          const data =
            cached ||
            parseContextTile(
              await loadJson(tile.file, controller.signal, refresh),
              category,
              tile,
            );
          if (!controller.signal.aborted) {
            tiles.delete(tile.file);
            tiles.set(tile.file, data);
            const oldest = tiles.keys().next().value;
            if (tiles.size > 32 && oldest !== undefined) tiles.delete(oldest);
          }
          return data.features;
        }),
      );
      if (!controller.signal.aborted) {
        indexes.set(category, index);
        setState({
          index,
          snapshot: {
            type: "FeatureCollection",
            category,
            features: loaded.flat(),
          },
          loading: false,
          error: false,
        });
      }
    }
    load().catch(() => {
      if (!controller.signal.aborted)
        setState((previous) => ({ ...previous, loading: false, error: true }));
    });
    return () => controller.abort();
  }, [category, enabled, bounds, zoomRequired, attempt]);
  return {
    ...state,
    zoomRequired,
    retry: () => setAttempt((value) => value + 1),
  };
}
