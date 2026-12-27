import distance from "@turf/distance";
import { osmElementForId, PLACE_INFO } from "./placeCategories";
import type { InterestPlace, PlaceCategory } from "./placeCategories";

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
/**
 * Returns a place's source-listed type as English words, such as "tennis court" for a sports
 * court's `tennis`, with "_" in a value as a space.
 */
function siteTypeWords({ category, siteType }: InterestPlace) {
  if (!siteType) return "";
  const words = siteType.replace(/_/g, " ");
  return category === "sports-court"
    ? words
        .split(";")
        .map((sport) => `${sport} court`)
        .join(" ")
    : words;
}

/**
 * Returns text in the user's language that searches should match a place against as well as its
 * English text, such as its category's translated names, or `""` for none.
 */
export type PlaceSearchWords = (place: InterestPlace) => string;

/**
 * Returns the text that searches and filters match a place against: its source values, its
 * source-listed type as words, its category's English names, for a place its source doesn't name
 * its OpenStreetMap element, such as "OSM node 123", and any `localWords` for it.
 */
function placeSearchText(place: InterestPlace, localWords?: PlaceSearchWords) {
  const osm = place.name ? undefined : osmElementForId(place.id);
  return [
    place.name,
    osm && `OSM ${osm.type} ${osm.id}`,
    place.address,
    place.scientificName,
    place.reuseServices,
    place.reuseItems,
    place.pickupProducts,
    place.amenityType,
    place.amenityStyle,
    siteTypeWords(place),
    PLACE_INFO[place.category].label,
    PLACE_INFO[place.category].singular,
    localWords?.(place),
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * Returns text in lowercase with accents and bidirectional formatting characters removed, for
 * matching searches. Those include isolates and Arabic letter marks, and the invisible tag
 * characters the pseudo-locales mark a translated message's values with (U+E007B and U+E007D).
 */
export const normalizePlaceSearch = (text: string) =>
  text
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069\u{E007B}\u{E007D}]/gu,
      "",
    )
    .toLocaleLowerCase();

/**
 * Returns the places that match a search, best matches first.
 *
 * Every word of the search must appear in the place's details or category name, in English or in
 * `localWords`, ignoring case and accents. Places whose name equals the search come first, then
 * names that start with it, then names that contain it, then other matches. Ties are broken by
 * distance from `origin`, then by name and id.
 *
 * @param places - The places to search.
 * @param search - The search text. Returns no places when blank.
 * @param origin - The `[longitude, latitude]` to sort equally good matches by distance from. When
 * left out, they are sorted by name.
 * @param localWords - Returns each place's text in the user's language to match as well, such as
 * its translated category names. Defaults to none.
 */
export function searchPlaces(
  places: InterestPlace[],
  search: string,
  origin?: readonly [number, number],
  localWords?: PlaceSearchWords,
) {
  const query = normalizePlaceSearch(search.trim());
  if (!query) return [];
  const terms = query.split(/\s+/);
  const rank = (place: InterestPlace) => {
    if (!place.name) return 3;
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
      const text = normalizePlaceSearch(placeSearchText(place, localWords));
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
        (a.place.name || "").localeCompare(b.place.name || "") ||
        a.place.id.localeCompare(b.place.id),
    )
    .map((match) => match.place);
}

/**
 * Returns the places that match a set of filters, in their original order.
 *
 * A place matches when its category is shown and its details or category name, in English or in
 * `localWords`, contain the search text, ignoring case and accents. Parks named as community
 * gardens are left out when the community garden itself is listed.
 *
 * @param places - The places to filter.
 * @param filters - The categories to show and the search text.
 * @param deduplicate - Whether to leave out OpenStreetMap places that duplicate a city place with
 * the same name within about 120 meters: public art that duplicates park artwork, and visitor
 * gardens and nature reserves that duplicate parks or community gardens. Defaults to `true`.
 * @param localWords - Returns each place's text in the user's language to match as well, such as
 * its translated category names. Defaults to none.
 */
export function filterPlaces(
  places: InterestPlace[],
  filters: PlaceFilters,
  deduplicate = true,
  localWords?: PlaceSearchWords,
) {
  const query = normalizePlaceSearch(filters.search.trim());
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
        /\bcommunity garden\b/i.test(place.name || "") &&
        gardenProperties.has(Number(place.id.replace("portland:park:", "")))
      ) &&
      filters[place.category] &&
      normalizePlaceSearch(placeSearchText(place, localWords)).includes(query),
  );
  if (!deduplicate) return matches;
  const existing = matches.filter((place) =>
    ["park", "community-garden", "park-artwork"].includes(place.category),
  );
  const normalizedName = (name = "") =>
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
    if (!equivalents.length || !place.name) return true;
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
