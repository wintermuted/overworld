import type { TFunction } from "i18next";
import type { Formatters } from "@overworld/i18n";
import {
  osmElementForId,
  placeCategoryForId,
  type InterestPlace,
  type OsmElement,
  type PlaceCategory,
  type PlaceSearchWords,
} from "@overworld/places/catalog";
import type { LineOverlayCategory } from "@overworld/places/lineOverlays";
import type {
  ContextCategory,
  ContextProperties,
} from "@overworld/places/contextOverlays";
import { placeCategoryName, placeCategorySingular } from "./placeLabels";

/**
 * Returns an OpenStreetMap element shown to the user, such as "OSM node 123".
 *
 * @param t - The app's translate function.
 * @param element - The element.
 */
function osmElementName(t: TFunction, element: OsmElement): string {
  switch (element.type) {
    case "node":
      return t("nearbyPlaces.osmElement.node", { id: element.id });
    case "way":
      return t("nearbyPlaces.osmElement.way", { id: element.id });
    case "relation":
      return t("nearbyPlaces.osmElement.relation", { id: element.id });
  }
}

/**
 * Returns the name shown for a place: the name from its source or, for a
 * place its source doesn't name, a name from the catalog, such as "Playground
 * with no name (OSM node 123)". Only a name from the source is data that
 * translation tools should leave alone.
 *
 * @param t - The app's translate function.
 * @param place - The place's id, and its name when the source has one.
 */
export function placeName(
  t: TFunction,
  place: Pick<InterestPlace, "id" | "name">,
): string {
  if (place.name) return place.name;
  const category = placeCategoryForId(place.id);
  const osm = osmElementForId(place.id);
  const element = osm ? osmElementName(t, osm) : place.id;
  switch (category) {
    case "splash-pad":
      return t("nearbyPlaces.unnamed.splashPad", { element });
    case "playground":
      return t("nearbyPlaces.unnamed.playground", { element });
    case "public-art":
      return t("nearbyPlaces.unnamed.publicArt", { element });
    case "skatepark":
      return t("nearbyPlaces.unnamed.skatepark", { element });
    case "sports-court":
      return t("nearbyPlaces.unnamed.sportsCourt", { element });
    case undefined:
      return place.id;
    default:
      return placeCategorySingular(t, category);
  }
}

/**
 * Returns the name of an OpenStreetMap site type code in the user's language,
 * such as "Tennis court" for a sports court's `tennis`.
 *
 * @param t - The app's translate function.
 * @param category - The place's category, which sets what the code means.
 * @param code - The OSM tag value.
 * @returns The name, or `undefined` when the catalog doesn't know the code.
 */
function siteTypeName(
  t: TFunction,
  category: PlaceCategory,
  code: string,
): string | undefined {
  if (category === "sports-court")
    switch (code) {
      case "basketball":
        return t("nearbyPlaces.siteTypes.sportsCourt.basketball");
      case "tennis":
        return t("nearbyPlaces.siteTypes.sportsCourt.tennis");
      case "pickleball":
        return t("nearbyPlaces.siteTypes.sportsCourt.pickleball");
      case "volleyball":
        return t("nearbyPlaces.siteTypes.sportsCourt.volleyball");
      case "beachvolleyball":
        return t("nearbyPlaces.siteTypes.sportsCourt.beachvolleyball");
      case "badminton":
        return t("nearbyPlaces.siteTypes.sportsCourt.badminton");
      case "netball":
        return t("nearbyPlaces.siteTypes.sportsCourt.netball");
    }
  if (category === "historic-site")
    switch (code) {
      case "monument":
        return t("nearbyPlaces.siteTypes.historicSite.monument");
      case "memorial":
        return t("nearbyPlaces.siteTypes.historicSite.memorial");
      case "ruins":
        return t("nearbyPlaces.siteTypes.historicSite.ruins");
      case "archaeological_site":
        return t("nearbyPlaces.siteTypes.historicSite.archaeologicalSite");
      case "building":
        return t("nearbyPlaces.siteTypes.historicSite.building");
      case "locomotive":
        return t("nearbyPlaces.siteTypes.historicSite.locomotive");
      case "ship":
        return t("nearbyPlaces.siteTypes.historicSite.ship");
    }
  if (category === "public-art")
    switch (code) {
      case "architecture":
        return t("nearbyPlaces.siteTypes.publicArt.architecture");
      case "bust":
        return t("nearbyPlaces.siteTypes.publicArt.bust");
      case "fountain":
        return t("nearbyPlaces.siteTypes.publicArt.fountain");
      case "graffiti":
        return t("nearbyPlaces.siteTypes.publicArt.graffiti");
      case "installation":
        return t("nearbyPlaces.siteTypes.publicArt.installation");
      case "mosaic":
        return t("nearbyPlaces.siteTypes.publicArt.mosaic");
      case "mural":
        return t("nearbyPlaces.siteTypes.publicArt.mural");
      case "painting":
        return t("nearbyPlaces.siteTypes.publicArt.painting");
      case "relief":
        return t("nearbyPlaces.siteTypes.publicArt.relief");
      case "sculpture":
        return t("nearbyPlaces.siteTypes.publicArt.sculpture");
      case "statue":
        return t("nearbyPlaces.siteTypes.publicArt.statue");
      case "stone":
        return t("nearbyPlaces.siteTypes.publicArt.stone");
      case "street_art":
        return t("nearbyPlaces.siteTypes.publicArt.streetArt");
    }
  return undefined;
}

/**
 * Returns the source-listed type of a sports court, historic site or piece of
 * public art, such as "Tennis court" or "Mural".
 *
 * @param t - The app's translate function.
 * @param formatList - Joins several types, such as a court's sports.
 * @param place - The place.
 * @returns The type, with `data` set when it's the source's own value because
 * the catalog doesn't know it, so translation tools should leave it alone. Or
 * `undefined` when the place has no type, or its type only repeats its
 * category, such as public art listed as `artwork`.
 */
export function placeSiteType(
  t: TFunction,
  formatList: Formatters["formatList"],
  place: Pick<InterestPlace, "category" | "siteType">,
): { text: string; data: boolean } | undefined {
  const { category } = place;
  if (!["sports-court", "historic-site", "public-art"].includes(category))
    return undefined;
  const codes = (place.siteType ?? "")
    .split(";")
    .map((code) => code.trim())
    .filter(
      (code) => code && !(category === "public-art" && code === "artwork"),
    );
  if (!codes.length) return undefined;
  const names = codes.map((code) => siteTypeName(t, category, code));
  return names.every((name) => name !== undefined)
    ? {
        text: formatList(names as string[], { type: "unit", style: "short" }),
        data: false,
      }
    : { text: codes.join(", ").replaceAll("_", " "), data: true };
}

/**
 * Returns the function that gives searches a place's text in the user's
 * language: its category's names, its source-listed type when the catalog
 * names it and, for a place its source doesn't name, the name {@link placeName}
 * gives it. The English text and the source's own values are matched anyway.
 *
 * The function remembers each place's text, so make a new one when the
 * language changes.
 *
 * @param t - The app's translate function.
 * @param formatList - Joins several types, such as a court's sports.
 */
export function placeSearchWords(
  t: TFunction,
  formatList: Formatters["formatList"],
): PlaceSearchWords {
  const categories = new Map<PlaceCategory, string>();
  const words = new WeakMap<InterestPlace, string>();
  return (place) => {
    const known = words.get(place);
    if (known !== undefined) return known;
    let category = categories.get(place.category);
    if (category === undefined) {
      category = `${placeCategoryName(t, place.category)} ${placeCategorySingular(t, place.category)}`;
      categories.set(place.category, category);
    }
    const type = placeSiteType(t, formatList, place);
    const text = [
      category,
      type?.data ? "" : type?.text,
      place.name ? "" : placeName(t, place),
    ]
      .filter(Boolean)
      .join(" ");
    words.set(place, text);
    return text;
  };
}

/** When the PedPDX crossings data was last updated: April 2023. */
const CROSSINGS_UPDATED = Date.UTC(2023, 3, 1, 12);
/** When the library relocations were checked against the official directory. */
const LIBRARIES_REVIEWED = Date.UTC(2026, 10, 18, 12);
/**
 * The tolerance, in degrees, that the sidewalk source generalizes shapes with
 * (`maxAllowableOffset` in `scripts/context-overlays.mjs`).
 */
const SIDEWALK_TOLERANCE = 0.000002;
/** About how far {@link SIDEWALK_TOLERANCE} is in Portland, in meters. */
const SIDEWALK_TOLERANCE_METERS = 0.2;

/**
 * Returns the note about what a data set includes and its limits, shown with
 * its source under "Data sources and coverage".
 *
 * When `npm run places:refresh` changes what a source includes, update its
 * note in the catalog too.
 *
 * @param t - The app's translate function.
 * @param formatters - Formats the dates and numbers in the notes.
 * @param source - The data set: a place category, line or context overlay
 * layer, or the neighborhoods layer.
 */
export function dataCoverage(
  t: TFunction,
  { formatDate, formatNumber }: Pick<Formatters, "formatDate" | "formatNumber">,
  source:
    | PlaceCategory
    | LineOverlayCategory
    | ContextCategory
    | "neighborhoods",
): string {
  switch (source) {
    case "park":
      return t("nearbyPlaces.coverage.park");
    case "food-cart-pod":
      return t("nearbyPlaces.coverage.foodCartPod");
    case "community-center":
      return t("nearbyPlaces.coverage.communityCenter");
    case "library":
      return t("nearbyPlaces.coverage.library", {
        date: formatDate(LIBRARIES_REVIEWED, {
          dateStyle: "long",
          timeZone: "UTC",
        }),
      });
    case "community-garden":
      return t("nearbyPlaces.coverage.communityGarden");
    case "farmers-market":
      return t("nearbyPlaces.coverage.farmersMarket");
    case "public-restroom":
      return t("nearbyPlaces.coverage.publicRestroom");
    case "heritage-tree":
      return t("nearbyPlaces.coverage.heritageTree");
    case "grocery-store":
      return t("nearbyPlaces.coverage.groceryStore");
    case "reuse-repair":
      return t("nearbyPlaces.coverage.reuseRepair");
    case "csa-pickup":
      return t("nearbyPlaces.coverage.csaPickup");
    case "bicycle-parking":
      return t("nearbyPlaces.coverage.bicycleParking");
    case "drinking-fountain":
    case "picnic-seating":
    case "park-artwork":
      return t("nearbyPlaces.coverage.parkAmenities");
    case "museum":
    case "art-gallery":
    case "theatre":
    case "arts-centre":
      return t("nearbyPlaces.coverage.culture");
    case "viewpoint":
    case "playground":
    case "splash-pad":
    case "historic-site":
    case "public-art":
    case "sports-court":
    case "skatepark":
    case "public-garden":
    case "nature-reserve":
    case "cafe":
    case "bakery":
      return t("nearbyPlaces.coverage.outings");
    case "neighborhoods":
      return t("nearbyPlaces.coverage.neighborhoods");
    case "park-trails":
      return t("nearbyPlaces.coverage.parkTrails");
    case "bicycle-network":
      return t("nearbyPlaces.coverage.bicycleNetwork");
    case "recommended-bike-routes":
      return t("nearbyPlaces.coverage.recommendedBikeRoutes");
    case "street-trees":
      return t("nearbyPlaces.coverage.streetTrees");
    case "sidewalks":
      return t("nearbyPlaces.coverage.sidewalks", {
        tolerance: formatNumber(SIDEWALK_TOLERANCE, {
          maximumSignificantDigits: 1,
        }),
        distance: formatNumber(SIDEWALK_TOLERANCE_METERS, {
          style: "unit",
          unit: "meter",
        }),
      });
    case "crossings":
      return t("nearbyPlaces.coverage.crossings", {
        date: formatDate(CROSSINGS_UPDATED, {
          year: "numeric",
          month: "long",
          timeZone: "UTC",
        }),
      });
    case "crossing-deficiencies":
      return t("nearbyPlaces.coverage.crossingDeficiencies");
  }
}

/**
 * Returns the title of a context overlay feature: its name from the source,
 * such as a tree's species, or else a name for its kind, such as "PedPDX
 * mapped crossing".
 *
 * @param t - The app's translate function.
 * @param category - The feature's overlay.
 * @param properties - The feature's source values.
 * @returns The title, and whether it's the source's name, which translation
 * tools should leave alone.
 */
export function contextFeatureName(
  t: TFunction,
  category: ContextCategory,
  properties: Pick<ContextProperties, "name">,
): { text: string; data: boolean } {
  if (properties.name) return { text: properties.name, data: true };
  switch (category) {
    case "street-trees":
      return {
        text: t("nearbyPlaces.contextFeatures.unnamed.streetTree"),
        data: false,
      };
    case "sidewalks":
      return {
        text: t("nearbyPlaces.contextFeatures.unnamed.sidewalk"),
        data: false,
      };
    case "crossings":
      return {
        text: t("nearbyPlaces.contextFeatures.unnamed.crossing"),
        data: false,
      };
    case "crossing-deficiencies":
      return {
        text: t("nearbyPlaces.contextFeatures.unnamed.crossingDeficiency"),
        data: false,
      };
  }
}

/**
 * Returns the note shown with every feature of a context overlay, such as
 * "Planning deficiency; not a live closure.".
 *
 * @param t - The app's translate function.
 * @param formatDate - Formats the date in the crossings note.
 * @param category - The overlay.
 * @returns The note, or `undefined` for sidewalks, which have none.
 */
export function contextFeatureNote(
  t: TFunction,
  formatDate: Formatters["formatDate"],
  category: ContextCategory,
): string | undefined {
  switch (category) {
    case "street-trees":
      return t("nearbyPlaces.contextFeatures.notes.streetTree");
    case "sidewalks":
      return undefined;
    case "crossings":
      return t("nearbyPlaces.contextFeatures.notes.crossing", {
        date: formatDate(CROSSINGS_UPDATED, {
          year: "numeric",
          month: "long",
          timeZone: "UTC",
        }),
      });
    case "crossing-deficiencies":
      return t("nearbyPlaces.contextFeatures.notes.crossingDeficiency");
  }
}
