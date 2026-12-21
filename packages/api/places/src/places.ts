import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import distance from "@turf/distance";

/**
 * The display settings for each place category: its plural `label`, the `singular` name of one
 * place, its icon name, its data file under `/data/places/` and its map color.
 */
export const PLACE_INFO = {
  park: {
    label: "Parks",
    singular: "Parks system site",
    icon: "tree",
    file: "parks.json",
    color: "#197346",
  },
  "food-cart-pod": {
    label: "Food-cart pods",
    singular: "Food-cart pod",
    icon: "cutlery",
    file: "food-cart-pods.json",
    color: "#a44c12",
  },
  "community-center": {
    label: "Community centers",
    singular: "Community center",
    icon: "users",
    file: "community-centers.json",
    color: "#7448a3",
  },
  library: {
    label: "Libraries",
    singular: "Public library",
    icon: "book",
    file: "libraries.json",
    color: "#176b95",
  },
  "community-garden": {
    label: "Community gardens",
    singular: "Community garden",
    icon: "leaf",
    file: "community-gardens.json",
    color: "#526d16",
  },
  "farmers-market": {
    label: "Farmers markets",
    singular: "Farmers market",
    icon: "shopping-basket",
    file: "farmers-markets.json",
    color: "#a32d58",
  },
  "public-restroom": {
    label: "Public restrooms",
    singular: "Parks-system restroom",
    icon: "restroom",
    file: "public-restrooms.json",
    color: "#1d6b73",
  },
  "heritage-tree": {
    label: "Heritage trees",
    singular: "Heritage tree",
    icon: "seedling",
    file: "heritage-trees.json",
    color: "#82561d",
  },
  "grocery-store": {
    label: "Grocery stores",
    singular: "Grocery store",
    icon: "shopping-cart",
    file: "grocery-stores.json",
    color: "#9d3e2f",
  },
  "reuse-repair": {
    label: "Reuse & repair",
    singular: "Resourceful PDX organization",
    icon: "recycle",
    file: "reuse-repair.json",
    color: "#336b43",
  },
  "csa-pickup": {
    label: "CSA pickups",
    singular: "CSA pickup site",
    icon: "carrot",
    file: "csa-pickups.json",
    color: "#8a6413",
  },
  "bicycle-parking": {
    label: "Bicycle parking",
    singular: "Bicycle rack",
    icon: "bicycle",
    file: "bicycle-parking.json",
    color: "#365eb0",
  },
  "drinking-fountain": {
    label: "Drinking fountains",
    singular: "Parks drinking-fountain asset",
    icon: "faucet-drip",
    file: "drinking-fountain.json",
    color: "#176b95",
  },
  "picnic-seating": {
    label: "Picnic & seating",
    singular: "Park table or bench",
    icon: "chair",
    file: "picnic-seating.json",
    color: "#805e32",
  },
  "park-artwork": {
    label: "Park artwork",
    singular: "Park artwork asset",
    icon: "palette",
    file: "park-artwork.json",
    color: "#8a4389",
  },
  museum: {
    label: "Museums",
    singular: "Museum",
    icon: "landmark",
    file: "museums.json",
    color: "#856019",
  },
  "art-gallery": {
    label: "Art galleries",
    singular: "Art gallery",
    icon: "images",
    file: "art-galleries.json",
    color: "#995388",
  },
  theatre: {
    label: "Theatres",
    singular: "Theatre / performing arts venue",
    icon: "masks-theater",
    file: "theatres.json",
    color: "#884758",
  },
  "arts-centre": {
    label: "Arts & cultural centres",
    singular: "Arts / cultural centre",
    icon: "paintbrush",
    file: "arts-centres.json",
    color: "#4f5c99",
  },
  viewpoint: {
    label: "Viewpoints & observation decks",
    singular: "Viewpoint / observation deck",
    icon: "binoculars",
    file: "viewpoints.json",
    color: "#296678",
  },
  playground: {
    label: "Playgrounds",
    singular: "Playground",
    icon: "child-reaching",
    file: "playgrounds.json",
    color: "#a44c12",
  },
  "splash-pad": {
    label: "Splash pads",
    singular: "Splash pad",
    icon: "water",
    file: "splash-pads.json",
    color: "#176b95",
  },
  "historic-site": {
    label: "Historic landmarks & monuments",
    singular: "Historic landmark / monument",
    icon: "monument",
    file: "historic-sites.json",
    color: "#805e32",
  },
  "public-art": {
    label: "Public art & murals",
    singular: "Source-mapped artwork / mural",
    icon: "spray-can",
    file: "public-art.json",
    color: "#8a4389",
  },
  "sports-court": {
    label: "Sports courts",
    singular: "Sports court",
    icon: "basketball",
    file: "sports-courts.json",
    color: "#9d3e2f",
  },
  skatepark: {
    label: "Skateparks",
    singular: "Skatepark",
    icon: "person-skating",
    file: "skateparks.json",
    color: "#4f5c99",
  },
  "public-garden": {
    label: "Visitor gardens",
    singular: "Visitor garden",
    icon: "spa",
    file: "public-gardens.json",
    color: "#526d16",
  },
  "nature-reserve": {
    label: "Nature reserves",
    singular: "Nature reserve",
    icon: "mountain-sun",
    file: "nature-reserves.json",
    color: "#336b43",
  },
  cafe: {
    label: "Cafés",
    singular: "Café",
    icon: "mug-saucer",
    file: "cafes.json",
    color: "#82561d",
  },
  bakery: {
    label: "Bakeries",
    singular: "Bakery",
    icon: "bread-slice",
    file: "bakeries.json",
    color: "#8a6413",
  },
} as const;
/** A kind of place, such as a park or library. */
export type PlaceCategory = keyof typeof PLACE_INFO;
/** A Portland-area position as `[longitude, latitude]`, in degrees. */
export type PlacePoint = [number, number];
/**
 * A place of interest from one of the Places data files.
 *
 * Most optional fields only appear on places of particular categories, as noted on each field.
 */
export interface InterestPlace {
  /**
   * The place's unique id. Its prefix identifies the place's category and source; see
   * {@link placeCategoryForId}.
   */
  id: string;
  /** The place's display name. Never empty. */
  name: string;
  /** The kind of place. */
  category: PlaceCategory;
  /** The place's position. */
  coordinates: PlacePoint;
  /** How precise `coordinates` is as a destination. Always `approximate`. */
  arrival: "approximate";
  /** The URL of the place's record in its source data. */
  sourceUrl: string;
  /** The place's street address. Unknown when left out. */
  address?: string;
  /** The place's website, as an `http` or `https` URL. Unknown when left out. */
  website?: string;
  /** For community gardens, the id of the park property the garden is on. */
  parkPropertyId?: number;
  /** For farmers markets, the days the market is open. */
  marketDays?: string;
  /** For farmers markets, the dates or season the market is open. */
  marketSeason?: string;
  /** For farmers markets, the market's opening hours. */
  marketHours?: string;
  /**
   * For public restrooms, the listed opening hours.
   *
   * - `listed-24-7`: the source lists the restroom as open all day, every day.
   * - `unknown`: the source doesn't list its hours.
   */
  restroomStatus?: "listed-24-7" | "unknown";
  /** For public restrooms, whether the source lists the restroom as ADA accessible. */
  restroomAda?: "yes" | "no" | "unknown";
  /** For heritage trees, the tree's scientific name. */
  scientificName?: string;
  /** For heritage trees, who owns the tree. */
  treeOwnership?: string;
  /** For reuse and repair organizations, the services they offer. */
  reuseServices?: string;
  /** For reuse and repair organizations, what they offer or accept. */
  reuseItems?: string;
  /** For CSA pickups, the season that pickups run, such as `June - November`. */
  pickupSeason?: string;
  /** For CSA pickups, the farm's main products. */
  pickupProducts?: string;
  /** For bicycle parking, the number of bicycle spaces. Unknown when left out. */
  bikeSpaces?: number;
  /** For bicycle parking, whether the spaces are covered. */
  bikeCovered?: "yes" | "no" | "unknown";
  /**
   * For park amenities, the kind of amenity: `Drinking Fountain` for drinking fountains, `Picnic
   * Table` or `Bench` for picnic and seating, and `Art Work` for park artwork.
   */
  amenityType?: "Drinking Fountain" | "Picnic Table" | "Bench" | "Art Work";
  /** For park amenities, the amenity's style, as named in the source. */
  amenityStyle?: string;
  /** For {@link OUTING_PLACE_CATEGORIES}, a more specific kind of site. Never empty. */
  siteType?: string;
}
/** The data file of a place category: its places with source details. */
export interface PlaceSnapshot {
  /** The data file format version. */
  version: 1;
  /** The category of every place in the file. */
  category: PlaceCategory;
  /** When the data was retrieved from its source, as an ISO 8601 date-time. */
  retrievedAt: string;
  /** When the source last updated the data, as an ISO 8601 date-time. Unknown when left out. */
  sourceUpdatedAt?: string;
  /** The name of the data's source. */
  source: string;
  /** The URL of the data's source. */
  sourceUrl: string;
  /** The name of the data's license. */
  license: string;
  /** The URL of the data's license. */
  licenseUrl: string;
  /** A description of what the data includes and its limits, for showing to the user. */
  coverage: string;
  /** The places, with unique ids. Never empty. */
  places: InterestPlace[];
}
/** The loading state of one place category. */
export interface PlaceSourceState {
  /** The category's data, or `undefined` before it has loaded. */
  snapshot?: PlaceSnapshot;
  /** Whether the data is being loaded. */
  loading: boolean;
  /** Whether the last load failed. */
  error: boolean;
}
/** Every place category, in display order. */
export const PLACE_CATEGORIES = Object.keys(PLACE_INFO) as PlaceCategory[];
/** The arts and culture place categories, whose data comes from OpenStreetMap. */
export const CULTURE_PLACE_CATEGORIES: PlaceCategory[] = [
  "museum",
  "art-gallery",
  "theatre",
  "arts-centre",
];
/** The outing place categories, whose data comes from OpenStreetMap and may have a `siteType`. */
export const OUTING_PLACE_CATEGORIES: PlaceCategory[] = [
  "viewpoint",
  "playground",
  "splash-pad",
  "historic-site",
  "public-art",
  "sports-court",
  "skatepark",
  "public-garden",
  "nature-reserve",
  "cafe",
  "bakery",
];
/** Every place category whose data comes from OpenStreetMap. */
export const OSM_PLACE_CATEGORIES: PlaceCategory[] = [
  "food-cart-pod",
  ...CULTURE_PLACE_CATEGORIES,
  ...OUTING_PLACE_CATEGORIES,
];
/** Returns the plural display name of a place category, such as `Parks`. */
export const categoryName = (category: PlaceCategory) =>
  PLACE_INFO[category].label;
/** Returns the name of a place category's icon. */
export const categoryIcon = (category: PlaceCategory) =>
  PLACE_INFO[category].icon;
/** Returns a new loading state for every place category, with nothing loaded or loading. */
export const emptyPlaceSources = (): Record<
  PlaceCategory,
  PlaceSourceState
> => ({
  park: { loading: false, error: false },
  "food-cart-pod": { loading: false, error: false },
  "community-center": { loading: false, error: false },
  library: { loading: false, error: false },
  "community-garden": { loading: false, error: false },
  "farmers-market": { loading: false, error: false },
  "public-restroom": { loading: false, error: false },
  "heritage-tree": { loading: false, error: false },
  "grocery-store": { loading: false, error: false },
  "reuse-repair": { loading: false, error: false },
  "csa-pickup": { loading: false, error: false },
  "bicycle-parking": { loading: false, error: false },
  "drinking-fountain": { loading: false, error: false },
  "picnic-seating": { loading: false, error: false },
  "park-artwork": { loading: false, error: false },
  museum: { loading: false, error: false },
  "art-gallery": { loading: false, error: false },
  theatre: { loading: false, error: false },
  "arts-centre": { loading: false, error: false },
  viewpoint: { loading: false, error: false },
  playground: { loading: false, error: false },
  "splash-pad": { loading: false, error: false },
  "historic-site": { loading: false, error: false },
  "public-art": { loading: false, error: false },
  "sports-court": { loading: false, error: false },
  skatepark: { loading: false, error: false },
  "public-garden": { loading: false, error: false },
  "nature-reserve": { loading: false, error: false },
  cafe: { loading: false, error: false },
  bakery: { loading: false, error: false },
});
/**
 * Returns the category of a place from its id, or `undefined` if the id doesn't match any known
 * category's format.
 */
export function placeCategoryForId(id: string): PlaceCategory | undefined {
  if (id?.startsWith("portland:park:")) return "park";
  if (id?.startsWith("metro:community-center:")) return "community-center";
  if (id?.startsWith("metro:library:")) return "library";
  if (
    /^portland:garden:[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(
      id || "",
    )
  )
    return "community-garden";
  if (/^portland:market:\d+$/.test(id || "")) return "farmers-market";
  if (/^portland:restroom:[1-9]\d*$/.test(id || "")) return "public-restroom";
  if (/^portland:tree:[1-9]\d*$/.test(id || "")) return "heritage-tree";
  if (/^portland:grocery:[1-9]\d*$/.test(id || "")) return "grocery-store";
  if (/^portland:reuse:[1-9]\d*$/.test(id || "")) return "reuse-repair";
  if (/^portland:csa:[1-9]\d*$/.test(id || "")) return "csa-pickup";
  if (/^portland:bike:[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(id || ""))
    return "bicycle-parking";
  const amenity =
    /^portland:(drinking-fountain|picnic-seating|park-artwork):[1-9]\d*$/.exec(
      id || "",
    );
  if (amenity) return amenity[1] as PlaceCategory;
  const osm = /^osm:([a-z-]+):(node|way|relation):([1-9]\d*)$/.exec(id || "");
  if (osm && Number.isSafeInteger(Number(osm[3]))) {
    return [...CULTURE_PLACE_CATEGORIES, ...OUTING_PLACE_CATEGORIES].find(
      (category) => category === osm[1],
    );
  }
  if (/^osm:(node|way|relation):\d+$/.test(id || "")) return "food-cart-pod";
  return undefined;
}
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
    typeof value.name === "string" &&
    Boolean(value.name.trim()) &&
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
    typeof value.coverage !== "string" ||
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
    coverage: value.coverage,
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

/**
 * The place filters chosen on the Places map.
 *
 * - Each category key is whether places of that category are shown.
 * - `search` is text that shown places must contain. Empty to show all places.
 */
export type PlaceFilters = Record<PlaceCategory, boolean> & { search: string };
/**
 * The filters the Places map starts with: every category shown except bicycle parking, picnic and
 * seating, cafés and bakeries, and no search text.
 */
export const DEFAULT_PLACE_FILTERS: PlaceFilters = {
  park: true,
  "food-cart-pod": true,
  "community-center": true,
  library: true,
  "community-garden": true,
  "farmers-market": true,
  "public-restroom": true,
  "heritage-tree": true,
  "grocery-store": true,
  "reuse-repair": true,
  "csa-pickup": true,
  "bicycle-parking": false,
  "drinking-fountain": true,
  "picnic-seating": false,
  "park-artwork": true,
  museum: true,
  "art-gallery": true,
  theatre: true,
  "arts-centre": true,
  viewpoint: true,
  playground: true,
  "splash-pad": true,
  "historic-site": true,
  "public-art": true,
  "sports-court": true,
  skatepark: true,
  "public-garden": true,
  "nature-reserve": true,
  cafe: false,
  bakery: false,
  search: "",
};
/** Returns the text of a place's fields that searches and filters match against. */
const placeSearchText = (place: InterestPlace) =>
  `${place.name} ${place.address || ""} ${place.scientificName || ""} ${place.reuseServices || ""} ${place.reuseItems || ""} ${place.pickupProducts || ""} ${place.amenityType || ""} ${place.amenityStyle || ""} ${place.siteType || ""}`;

/** Returns text in lowercase with accents removed, for matching searches. */
export const normalizePlaceSearch = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();

/**
 * Returns the places that match a search, best matches first.
 *
 * Every word of the search must appear in the place's details or category name, ignoring case and
 * accents. Places whose name equals the search come first, then names that start with it, then
 * names that contain it, then other matches. Ties are broken by distance from `origin`, then by
 * name and id.
 *
 * @param places - The places to search.
 * @param search - The search text. Returns no places when blank.
 * @param origin - The `[longitude, latitude]` to sort equally good matches by distance from. When
 * left out, they are sorted by name.
 */
export function searchPlaces(
  places: InterestPlace[],
  search: string,
  origin?: readonly [number, number],
) {
  const query = normalizePlaceSearch(search.trim());
  if (!query) return [];
  const terms = query.split(/\s+/);
  const rank = (place: InterestPlace) => {
    const name = normalizePlaceSearch(place.name);
    return name === query
      ? 0
      : name.startsWith(query)
        ? 1
        : name.includes(query)
          ? 2
          : 3;
  };
  return places
    .filter((place) => {
      const text = normalizePlaceSearch(
        `${placeSearchText(place)} ${PLACE_INFO[place.category].label} ${PLACE_INFO[place.category].singular}`,
      );
      return terms.every((term) => text.includes(term));
    })
    .map((place) => ({
      place,
      rank: rank(place),
      distance: origin
        ? distance([origin[0], origin[1]], place.coordinates)
        : 0,
    }))
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        a.distance - b.distance ||
        a.place.name.localeCompare(b.place.name) ||
        a.place.id.localeCompare(b.place.id),
    )
    .map((match) => match.place);
}

/**
 * Returns the places that match a set of filters, in their original order.
 *
 * A place matches when its category is shown and its details contain the search text, ignoring
 * case. Parks named as community gardens are left out when the community garden itself is listed.
 *
 * @param places - The places to filter.
 * @param filters - The categories to show and the search text.
 * @param deduplicate - Whether to leave out OpenStreetMap places that duplicate a city place with
 * the same name within about 120 meters: public art that duplicates park artwork, and visitor
 * gardens and nature reserves that duplicate parks or community gardens. Defaults to `true`.
 */
export function filterPlaces(
  places: InterestPlace[],
  filters: PlaceFilters,
  deduplicate = true,
) {
  const query = filters.search.trim().toLocaleLowerCase();
  const gardenProperties = new Set(
    places
      .filter((place) => place.category === "community-garden")
      .map((place) => place.parkPropertyId)
      .filter((id) => id !== undefined),
  );
  const matches = places.filter(
    (place) =>
      !(
        place.category === "park" &&
        /\bcommunity garden\b/i.test(place.name) &&
        gardenProperties.has(Number(place.id.replace("portland:park:", "")))
      ) &&
      filters[place.category] &&
      placeSearchText(place).toLocaleLowerCase().includes(query),
  );
  if (!deduplicate) return matches;
  const existing = matches.filter((place) =>
    ["park", "community-garden", "park-artwork"].includes(place.category),
  );
  const normalizedName = (name: string) =>
    name
      .toLocaleLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]/g, "");
  return matches.filter((place) => {
    const equivalents: PlaceCategory[] =
      place.category === "public-art"
        ? ["park-artwork"]
        : ["public-garden", "nature-reserve"].includes(place.category)
          ? ["park", "community-garden"]
          : [];
    if (!equivalents.length) return true;
    return !existing.some(
      (other) =>
        equivalents.includes(other.category) &&
        normalizedName(place.name) === normalizedName(other.name) &&
        Math.hypot(
          (place.coordinates[0] - other.coordinates[0]) * 78000,
          (place.coordinates[1] - other.coordinates[1]) * 111000,
        ) <= 120,
    );
  });
}
/**
 * Returns whether a place lies within a map area, including its edges.
 *
 * @param place - The place to check.
 * @param bounds - The area as `[west, south, east, north]`, in degrees.
 */
export function placeInBounds(
  place: InterestPlace,
  bounds: [number, number, number, number],
) {
  const [lng, lat] = place.coordinates;
  return (
    lng >= bounds[0] && lng <= bounds[2] && lat >= bounds[1] && lat <= bounds[3]
  );
}
/**
 * Returns the app path of a place's detail page.
 *
 * @param id - The place's id.
 * @param viewSearch - A query string, starting with `?`, to add to the path, such as one from
 * `placesViewSearch`. Defaults to none.
 */
export function placeDetailLink(id: string, viewSearch = "") {
  return `/nearby/places/${encodeURIComponent(id)}${viewSearch}`;
}
/**
 * Returns the app path of the trip planner with a place as the destination.
 *
 * @param place - The destination.
 * @param origin - The trip's start as `[longitude, latitude]`. Left out of the link when missing
 * or invalid.
 * @param originMode - Where `origin` came from: `device`, `area` or `pin`. Ignored for other
 * values or without a valid `origin`.
 * @param viewSearch - The Places view query string to return to from the planner. Left out of the
 * link when missing.
 */
export function placePlannerLink(
  place: InterestPlace,
  origin?: number[],
  originMode?: string,
  viewSearch?: string,
) {
  const params = new URLSearchParams({
    toPlaceId: place.id,
    toCoord: place.coordinates.join(","),
    confirmPlace: "1",
  });
  if (viewSearch) params.set("placesView", viewSearch);
  if (origin?.length === 2 && origin.every(Number.isFinite)) {
    params.set("fromCoord", origin.join(","));
    if (originMode && ["device", "area", "pin"].includes(originMode))
      params.set("fromOrigin", originMode);
  }
  return `/nearby/planner?${params}`;
}
