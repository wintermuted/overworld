import type { TFunction } from "i18next";
import type { PlaceCategory } from "@overworld/places/catalog";
import type { LineOverlayCategory } from "@overworld/places/lineOverlays";
import type { ContextCategory } from "@overworld/places/contextOverlays";
import type { PlacePreset } from "@overworld/places/discovery";

/** Which places the places view shows: the map area, saved places or places along a trip. */
export type PlacesScope = "map area" | "saved view" | "trip corridor";

/**
 * Returns the plural name of a place category shown to the user, such as
 * "Parks".
 *
 * @param t - The app's translate function.
 * @param category - The place category.
 */
export function placeCategoryName(
  t: TFunction,
  category: PlaceCategory,
): string {
  switch (category) {
    case "park":
      return t("nearbyPlaces.categories.park");
    case "food-cart-pod":
      return t("nearbyPlaces.categories.foodCartPod");
    case "community-center":
      return t("nearbyPlaces.categories.communityCenter");
    case "library":
      return t("nearbyPlaces.categories.library");
    case "community-garden":
      return t("nearbyPlaces.categories.communityGarden");
    case "farmers-market":
      return t("nearbyPlaces.categories.farmersMarket");
    case "public-restroom":
      return t("nearbyPlaces.categories.publicRestroom");
    case "heritage-tree":
      return t("nearbyPlaces.categories.heritageTree");
    case "grocery-store":
      return t("nearbyPlaces.categories.groceryStore");
    case "reuse-repair":
      return t("nearbyPlaces.categories.reuseRepair");
    case "csa-pickup":
      return t("nearbyPlaces.categories.csaPickup");
    case "bicycle-parking":
      return t("nearbyPlaces.categories.bicycleParking");
    case "drinking-fountain":
      return t("nearbyPlaces.categories.drinkingFountain");
    case "picnic-seating":
      return t("nearbyPlaces.categories.picnicSeating");
    case "park-artwork":
      return t("nearbyPlaces.categories.parkArtwork");
    case "museum":
      return t("nearbyPlaces.categories.museum");
    case "art-gallery":
      return t("nearbyPlaces.categories.artGallery");
    case "theatre":
      return t("nearbyPlaces.categories.theatre");
    case "arts-centre":
      return t("nearbyPlaces.categories.artsCentre");
    case "viewpoint":
      return t("nearbyPlaces.categories.viewpoint");
    case "playground":
      return t("nearbyPlaces.categories.playground");
    case "splash-pad":
      return t("nearbyPlaces.categories.splashPad");
    case "historic-site":
      return t("nearbyPlaces.categories.historicSite");
    case "public-art":
      return t("nearbyPlaces.categories.publicArt");
    case "sports-court":
      return t("nearbyPlaces.categories.sportsCourt");
    case "skatepark":
      return t("nearbyPlaces.categories.skatepark");
    case "public-garden":
      return t("nearbyPlaces.categories.publicGarden");
    case "nature-reserve":
      return t("nearbyPlaces.categories.natureReserve");
    case "cafe":
      return t("nearbyPlaces.categories.cafe");
    case "bakery":
      return t("nearbyPlaces.categories.bakery");
  }
}

/**
 * Returns the name of one place in a category shown to the user, such as
 * "Public library".
 *
 * @param t - The app's translate function.
 * @param category - The place category.
 */
export function placeCategorySingular(
  t: TFunction,
  category: PlaceCategory,
): string {
  switch (category) {
    case "park":
      return t("nearbyPlaces.categorySingular.park");
    case "food-cart-pod":
      return t("nearbyPlaces.categorySingular.foodCartPod");
    case "community-center":
      return t("nearbyPlaces.categorySingular.communityCenter");
    case "library":
      return t("nearbyPlaces.categorySingular.library");
    case "community-garden":
      return t("nearbyPlaces.categorySingular.communityGarden");
    case "farmers-market":
      return t("nearbyPlaces.categorySingular.farmersMarket");
    case "public-restroom":
      return t("nearbyPlaces.categorySingular.publicRestroom");
    case "heritage-tree":
      return t("nearbyPlaces.categorySingular.heritageTree");
    case "grocery-store":
      return t("nearbyPlaces.categorySingular.groceryStore");
    case "reuse-repair":
      return t("nearbyPlaces.categorySingular.reuseRepair");
    case "csa-pickup":
      return t("nearbyPlaces.categorySingular.csaPickup");
    case "bicycle-parking":
      return t("nearbyPlaces.categorySingular.bicycleParking");
    case "drinking-fountain":
      return t("nearbyPlaces.categorySingular.drinkingFountain");
    case "picnic-seating":
      return t("nearbyPlaces.categorySingular.picnicSeating");
    case "park-artwork":
      return t("nearbyPlaces.categorySingular.parkArtwork");
    case "museum":
      return t("nearbyPlaces.categorySingular.museum");
    case "art-gallery":
      return t("nearbyPlaces.categorySingular.artGallery");
    case "theatre":
      return t("nearbyPlaces.categorySingular.theatre");
    case "arts-centre":
      return t("nearbyPlaces.categorySingular.artsCentre");
    case "viewpoint":
      return t("nearbyPlaces.categorySingular.viewpoint");
    case "playground":
      return t("nearbyPlaces.categorySingular.playground");
    case "splash-pad":
      return t("nearbyPlaces.categorySingular.splashPad");
    case "historic-site":
      return t("nearbyPlaces.categorySingular.historicSite");
    case "public-art":
      return t("nearbyPlaces.categorySingular.publicArt");
    case "sports-court":
      return t("nearbyPlaces.categorySingular.sportsCourt");
    case "skatepark":
      return t("nearbyPlaces.categorySingular.skatepark");
    case "public-garden":
      return t("nearbyPlaces.categorySingular.publicGarden");
    case "nature-reserve":
      return t("nearbyPlaces.categorySingular.natureReserve");
    case "cafe":
      return t("nearbyPlaces.categorySingular.cafe");
    case "bakery":
      return t("nearbyPlaces.categorySingular.bakery");
  }
}

/**
 * Returns the title of a cluster of places in one category on the map, such
 * as "3 parks". Each category has its own message, so the noun can take the
 * form the count needs.
 *
 * @param t - The app's translate function.
 * @param category - The category of the places in the cluster.
 * @param count - How many places the cluster holds.
 */
export function placeClusterTitle(
  t: TFunction,
  category: PlaceCategory,
  count: number,
): string {
  switch (category) {
    case "park":
      return t("nearbyPlaces.clusters.park", { count });
    case "food-cart-pod":
      return t("nearbyPlaces.clusters.foodCartPod", { count });
    case "community-center":
      return t("nearbyPlaces.clusters.communityCenter", { count });
    case "library":
      return t("nearbyPlaces.clusters.library", { count });
    case "community-garden":
      return t("nearbyPlaces.clusters.communityGarden", { count });
    case "farmers-market":
      return t("nearbyPlaces.clusters.farmersMarket", { count });
    case "public-restroom":
      return t("nearbyPlaces.clusters.publicRestroom", { count });
    case "heritage-tree":
      return t("nearbyPlaces.clusters.heritageTree", { count });
    case "grocery-store":
      return t("nearbyPlaces.clusters.groceryStore", { count });
    case "reuse-repair":
      return t("nearbyPlaces.clusters.reuseRepair", { count });
    case "csa-pickup":
      return t("nearbyPlaces.clusters.csaPickup", { count });
    case "bicycle-parking":
      return t("nearbyPlaces.clusters.bicycleParking", { count });
    case "drinking-fountain":
      return t("nearbyPlaces.clusters.drinkingFountain", { count });
    case "picnic-seating":
      return t("nearbyPlaces.clusters.picnicSeating", { count });
    case "park-artwork":
      return t("nearbyPlaces.clusters.parkArtwork", { count });
    case "museum":
      return t("nearbyPlaces.clusters.museum", { count });
    case "art-gallery":
      return t("nearbyPlaces.clusters.artGallery", { count });
    case "theatre":
      return t("nearbyPlaces.clusters.theatre", { count });
    case "arts-centre":
      return t("nearbyPlaces.clusters.artsCentre", { count });
    case "viewpoint":
      return t("nearbyPlaces.clusters.viewpoint", { count });
    case "playground":
      return t("nearbyPlaces.clusters.playground", { count });
    case "splash-pad":
      return t("nearbyPlaces.clusters.splashPad", { count });
    case "historic-site":
      return t("nearbyPlaces.clusters.historicSite", { count });
    case "public-art":
      return t("nearbyPlaces.clusters.publicArt", { count });
    case "sports-court":
      return t("nearbyPlaces.clusters.sportsCourt", { count });
    case "skatepark":
      return t("nearbyPlaces.clusters.skatepark", { count });
    case "public-garden":
      return t("nearbyPlaces.clusters.publicGarden", { count });
    case "nature-reserve":
      return t("nearbyPlaces.clusters.natureReserve", { count });
    case "cafe":
      return t("nearbyPlaces.clusters.cafe", { count });
    case "bakery":
      return t("nearbyPlaces.clusters.bakery", { count });
  }
}

/**
 * Returns the name of a line overlay layer shown to the user, such as
 * "Park trails".
 *
 * @param t - The app's translate function.
 * @param category - The line overlay layer.
 */
export function lineOverlayName(
  t: TFunction,
  category: LineOverlayCategory,
): string {
  switch (category) {
    case "park-trails":
      return t("nearbyPlaces.lineOverlays.parkTrails");
    case "bicycle-network":
      return t("nearbyPlaces.lineOverlays.bicycleNetwork");
    case "recommended-bike-routes":
      return t("nearbyPlaces.lineOverlays.recommendedBikeRoutes");
  }
}

/**
 * Returns the name of a context overlay layer shown to the user, such as
 * "Street trees".
 *
 * @param t - The app's translate function.
 * @param category - The context overlay layer.
 */
export function contextOverlayName(
  t: TFunction,
  category: ContextCategory,
): string {
  switch (category) {
    case "street-trees":
      return t("nearbyPlaces.contextOverlays.streetTrees");
    case "sidewalks":
      return t("nearbyPlaces.contextOverlays.sidewalks");
    case "crossings":
      return t("nearbyPlaces.contextOverlays.crossings");
    case "crossing-deficiencies":
      return t("nearbyPlaces.contextOverlays.crossingDeficiencies");
  }
}

/**
 * Returns the warning shown when a context overlay layer is on but the map is
 * zoomed out too far to draw it, such as "Zoom in to level 14 or closer to see
 * street trees." Each layer has its own message, so the name can take the form
 * the sentence needs.
 *
 * @param t - The app's translate function.
 * @param category - The context overlay layer.
 * @param zoom - The lowest zoom level that shows the layer, already formatted.
 */
export function contextOverlayZoomWarning(
  t: TFunction,
  category: ContextCategory,
  zoom: string,
): string {
  switch (category) {
    case "street-trees":
      return t("nearbyPlaces.layers.zoomWarning.streetTrees", { zoom });
    case "sidewalks":
      return t("nearbyPlaces.layers.zoomWarning.sidewalks", { zoom });
    case "crossings":
      return t("nearbyPlaces.layers.zoomWarning.crossings", { zoom });
    case "crossing-deficiencies":
      return t("nearbyPlaces.layers.zoomWarning.crossingDeficiencies", {
        zoom,
      });
  }
}

/**
 * Returns the name of a places discovery preset shown to the user, such as
 * "Park day", or "Default places" for the default preset.
 *
 * @param t - The app's translate function.
 * @param preset - The preset.
 */
export function placePresetName(t: TFunction, preset: PlacePreset): string {
  switch (preset) {
    case "parks":
      return t("nearbyPlaces.presets.parks");
    case "errands":
      return t("nearbyPlaces.presets.errands");
    case "cycling":
      return t("nearbyPlaces.presets.cycling");
    case "default":
      return t("nearbyPlaces.discovery.defaultPlaces");
  }
}

/**
 * Returns the noun for which places are shown, such as "map area", used
 * inside sentences like "Places in map area".
 *
 * @param t - The app's translate function.
 * @param scope - Which places are shown.
 */
export function placesScopeName(t: TFunction, scope: PlacesScope): string {
  switch (scope) {
    case "map area":
      return t("nearbyPlaces.scopes.mapArea");
    case "saved view":
      return t("nearbyPlaces.scopes.savedView");
    case "trip corridor":
      return t("nearbyPlaces.scopes.tripCorridor");
  }
}
