import {
  neighborhoodNamesInArea,
  type NeighborhoodSnapshot,
} from "@overworld/places/neighborhoods";
import {
  linesInArea,
  type LineOverlaySnapshot,
} from "@overworld/places/lineOverlays";
import {
  contextFeaturesInArea,
  type ContextSnapshot,
  type MapBounds,
} from "@overworld/places/contextOverlays";
import type { AreaListItem } from "./MapLayerAreaList";

/** Returns the neighborhoods in a map area, for a `MapLayerAreaList`. */
export const neighborhoodItems = (
  snapshot: NeighborhoodSnapshot,
  bounds: MapBounds,
): AreaListItem[] =>
  neighborhoodNamesInArea(snapshot, bounds).map((name) => ({
    key: name,
    name,
  }));

/** Returns a line overlay's lines in a map area, for a `MapLayerAreaList`. */
export const lineItems = (
  snapshot: LineOverlaySnapshot,
  bounds: MapBounds,
): AreaListItem[] =>
  linesInArea(snapshot, bounds).map(({ name, caution }) => ({
    key: `${caution}:${name}`,
    name,
    caution,
  }));

/**
 * Returns a context overlay's features in a map area, for a
 * `MapLayerAreaList`. Features with the same name and detail, such as several
 * deficiencies at one intersection, are listed once with their count.
 */
export const contextItems = (
  snapshot: ContextSnapshot,
  bounds: MapBounds,
): AreaListItem[] => {
  const items = new Map<string, AreaListItem & { count: number }>();
  for (const { properties } of contextFeaturesInArea(snapshot, bounds)) {
    const key = JSON.stringify([properties.name, properties.detail]);
    const item = items.get(key);
    if (item) item.count += 1;
    else
      items.set(key, {
        key,
        name: properties.name,
        detail: properties.detail,
        count: 1,
      });
  }
  return [...items.values()];
};
