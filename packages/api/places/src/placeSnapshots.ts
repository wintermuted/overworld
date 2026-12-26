import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  OUTING_PLACE_CATEGORIES,
  PLACE_CATEGORIES,
  PLACE_INFO,
  UNNAMED_PLACE_CATEGORIES,
  categoryName,
  emptyPlaceSources,
  osmElementForId,
  placeCategoryForId,
} from "./placeCategories";
import type {
  InterestPlace,
  PlaceCategory,
  PlacePoint,
  PlaceSnapshot,
} from "./placeCategories";

/** The loaded data of each place category, shared between callers. */
const cache = new Map<PlaceCategory, PlaceSnapshot>();
/** Returns whether a value is a non-`null` object. */
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
/** Returns whether a value is an `http` or `https` URL string. */
export const safePlaceUrl = (value: unknown): value is string =>
  typeof value === "string" && /^https?:\/\//i.test(value);
/**
 * Returns whether a value is a {@link PlacePoint} in the Portland area: longitude from `-123` to
 * `-122` and latitude from `45.3` to `45.8`, inclusive.
 */
export const validPlacePoint = (value: unknown): value is PlacePoint =>
  Array.isArray(value) &&
  value.length === 2 &&
  value.every(Number.isFinite) &&
  value[0] >= -123 &&
  value[0] <= -122 &&
  value[1] >= 45.3 &&
  value[1] <= 45.8;

/**
 * Returns whether a value is a valid place of a category, including only the optional fields that
 * category may have.
 */
function isPlace(
  value: unknown,
  category: PlaceCategory,
): value is InterestPlace {
  return (
    record(value) &&
    typeof value.id === "string" &&
    Boolean(value.id) &&
    placeCategoryForId(value.id) === category &&
    (typeof value.name === "string"
      ? Boolean(value.name.trim())
      : value.name === undefined &&
        UNNAMED_PLACE_CATEGORIES.includes(category) &&
        osmElementForId(value.id) !== undefined) &&
    value.category === category &&
    validPlacePoint(value.coordinates) &&
    value.arrival === "approximate" &&
    safePlaceUrl(value.sourceUrl) &&
    (value.address === undefined || typeof value.address === "string") &&
    (value.website === undefined || safePlaceUrl(value.website)) &&
    (value.parkPropertyId === undefined ||
      (category === "community-garden" &&
        Number.isInteger(value.parkPropertyId) &&
        Number(value.parkPropertyId) > 0)) &&
    ["marketDays", "marketSeason", "marketHours"].every(
      (key) =>
        value[key] === undefined ||
        (category === "farmers-market" && typeof value[key] === "string"),
    ) &&
    (value.restroomStatus === undefined ||
      (category === "public-restroom" &&
        typeof value.restroomStatus === "string" &&
        ["listed-24-7", "unknown"].includes(value.restroomStatus))) &&
    (value.restroomAda === undefined ||
      (category === "public-restroom" &&
        typeof value.restroomAda === "string" &&
        ["yes", "no", "unknown"].includes(value.restroomAda))) &&
    ["scientificName", "treeOwnership"].every(
      (key) =>
        value[key] === undefined ||
        (category === "heritage-tree" && typeof value[key] === "string"),
    ) &&
    ["reuseServices", "reuseItems"].every(
      (key) =>
        value[key] === undefined ||
        (category === "reuse-repair" && typeof value[key] === "string"),
    ) &&
    ["pickupSeason", "pickupProducts"].every(
      (key) =>
        value[key] === undefined ||
        (category === "csa-pickup" && typeof value[key] === "string"),
    ) &&
    (value.bikeSpaces === undefined ||
      (category === "bicycle-parking" &&
        Number.isInteger(value.bikeSpaces) &&
        Number(value.bikeSpaces) >= 0)) &&
    (value.bikeCovered === undefined ||
      (category === "bicycle-parking" &&
        typeof value.bikeCovered === "string" &&
        ["yes", "no", "unknown"].includes(value.bikeCovered))) &&
    (value.amenityType === undefined ||
      (category === "drinking-fountain"
        ? value.amenityType === "Drinking Fountain"
        : category === "picnic-seating"
          ? ["Picnic Table", "Bench"].includes(String(value.amenityType))
          : category === "park-artwork" && value.amenityType === "Art Work")) &&
    (value.amenityStyle === undefined ||
      (["drinking-fountain", "picnic-seating", "park-artwork"].includes(
        category,
      ) &&
        typeof value.amenityStyle === "string")) &&
    (value.siteType === undefined ||
      (OUTING_PLACE_CATEGORIES.includes(category) &&
        typeof value.siteType === "string" &&
        Boolean(value.siteType.trim())))
  );
}

/**
 * Checks and returns the data file of a place category.
 *
 * @param value - The parsed JSON of the data file.
 * @param category - The category the file must belong to.
 * @returns The category's data, with only the known top-level fields copied.
 * @throws `Error` if the data is malformed, belongs to another category, has no places, or has
 * duplicate place ids.
 */
export function parsePlaceSnapshot(
  value: unknown,
  category: PlaceCategory,
): PlaceSnapshot {
  if (
    !record(value) ||
    value.version !== 1 ||
    value.category !== category ||
    typeof value.retrievedAt !== "string" ||
    !Number.isFinite(Date.parse(value.retrievedAt)) ||
    (value.sourceUpdatedAt !== undefined &&
      (typeof value.sourceUpdatedAt !== "string" ||
        !Number.isFinite(Date.parse(value.sourceUpdatedAt)))) ||
    typeof value.source !== "string" ||
    !safePlaceUrl(value.sourceUrl) ||
    typeof value.license !== "string" ||
    !safePlaceUrl(value.licenseUrl) ||
    !Array.isArray(value.places) ||
    !value.places.length ||
    !value.places.every((place) => isPlace(place, category)) ||
    new Set(value.places.map((place) => place.id)).size !== value.places.length
  ) {
    throw new Error(`Invalid ${category} snapshot`);
  }
  // All fields were validated above; return a typed record without trusting fetch's JSON type.
  return {
    version: 1,
    category,
    retrievedAt: value.retrievedAt,
    sourceUpdatedAt: value.sourceUpdatedAt as string | undefined,
    source: value.source,
    sourceUrl: value.sourceUrl,
    license: value.license,
    licenseUrl: value.licenseUrl,
    places: value.places as InterestPlace[],
  };
}

/**
 * Loads the data file of a place category from `/data/places/`.
 *
 * Loaded data is kept in memory and reused by later calls, unless the request was aborted.
 *
 * @param category - The category to load.
 * @param signal - Aborts the request. When left out, the request can't be aborted.
 * @param refresh - Whether to fetch the file again, bypassing the in-memory and HTTP caches.
 * Defaults to `false`.
 * @returns The category's data.
 * @throws `Error` if the response status is not OK or the data is invalid.
 */
export async function loadPlaceSnapshot(
  category: PlaceCategory,
  signal?: AbortSignal,
  refresh = false,
) {
  if (!refresh && cache.has(category)) return cache.get(category);
  const response = await fetch(
    `${(process.env.PUBLIC_URL || "").replace(/\/$/, "")}/data/places/${PLACE_INFO[category].file}`,
    {
      signal,
      ...(refresh ? { cache: "reload" as const } : {}),
    },
  );
  if (!response.ok) throw new Error(`Could not load ${categoryName(category)}`);
  const snapshot = parsePlaceSnapshot(await response.json(), category);
  if (!signal?.aborted) cache.set(category, snapshot);
  return snapshot;
}

/**
 * Returns the places of every category, loading all categories when enabled.
 *
 * Each category loads separately, so one failing doesn't stop the others. Disabling the catalog or
 * unmounting aborts any loads in progress.
 *
 * @param enabled - Whether to load the places.
 * @returns The loading state of each category as `sources`, the loaded places of every category as
 * `places`, and `retry`, which loads one category again, bypassing the caches.
 */
export function usePlaceCatalog(enabled: boolean) {
  const [sources, setSources] = useState(emptyPlaceSources);
  const requests = useRef(new Map<PlaceCategory, AbortController>());
  const load = useCallback((category: PlaceCategory, refresh = false) => {
    requests.current.get(category)?.abort();
    const controller = new AbortController();
    requests.current.set(category, controller);
    setSources((previous) => ({
      ...previous,
      [category]: { ...previous[category], loading: true, error: false },
    }));
    loadPlaceSnapshot(category, controller.signal, refresh)
      .then((snapshot) => {
        if (!controller.signal.aborted) {
          setSources((previous) => ({
            ...previous,
            [category]: { snapshot, loading: false, error: false },
          }));
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setSources((previous) => ({
            ...previous,
            [category]: { ...previous[category], loading: false, error: true },
          }));
        }
      });
  }, []);
  useEffect(() => {
    if (!enabled) return;
    PLACE_CATEGORIES.forEach((category) => load(category));
    const active = requests.current;
    return () => {
      active.forEach((controller) => controller.abort());
      active.clear();
    };
  }, [enabled, load]);
  const places = useMemo(
    () =>
      PLACE_CATEGORIES.flatMap(
        (category) => sources[category].snapshot?.places ?? [],
      ),
    [sources],
  );
  return {
    sources,
    places,
    retry: (category: PlaceCategory) => load(category, true),
  };
}
