import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faTree,
  faBasketShopping,
  faUsers,
  faSignsPost,
  faLandmark,
  faPersonRunning,
} from "@fortawesome/free-solid-svg-icons";
import type { TFunction } from "i18next";
import {
  CULTURE_PLACE_CATEGORIES,
  type PlaceCategory,
} from "@overworld/places/catalog";

/** A group of place categories in the category filters. */
export type CategoryGroupId =
  | "parks"
  | "food"
  | "community"
  | "culture"
  | "recreation"
  | "amenities";

/**
 * Returns the name of a category group shown to the user, such as
 * "Parks & nature".
 *
 * @param t - The app's translate function.
 * @param id - The category group.
 */
export function categoryGroupName(t: TFunction, id: CategoryGroupId): string {
  switch (id) {
    case "parks":
      return t("nearbyPlaces.categoryGroups.parks");
    case "food":
      return t("nearbyPlaces.categoryGroups.food");
    case "community":
      return t("nearbyPlaces.categoryGroups.community");
    case "culture":
      return t("nearbyPlaces.categoryGroups.culture");
    case "recreation":
      return t("nearbyPlaces.categoryGroups.recreation");
    case "amenities":
      return t("nearbyPlaces.categoryGroups.amenities");
  }
}

/** The groups the place category filters are shown in, in display order. */
export const CATEGORY_GROUPS: {
  id: CategoryGroupId;
  icon: IconDefinition;
  colorCategory: PlaceCategory;
  categories: PlaceCategory[];
}[] = [
  {
    id: "parks",
    icon: faTree,
    colorCategory: "park",
    categories: [
      "park",
      "community-garden",
      "heritage-tree",
      "park-artwork",
      "viewpoint",
      "public-garden",
      "nature-reserve",
    ],
  },
  {
    id: "food",
    icon: faBasketShopping,
    colorCategory: "food-cart-pod",
    categories: [
      "food-cart-pod",
      "farmers-market",
      "grocery-store",
      "csa-pickup",
      "cafe",
      "bakery",
    ],
  },
  {
    id: "community",
    icon: faUsers,
    colorCategory: "community-center",
    categories: ["community-center", "library", "reuse-repair"],
  },
  {
    id: "culture",
    icon: faLandmark,
    colorCategory: "museum",
    categories: [...CULTURE_PLACE_CATEGORIES, "historic-site", "public-art"],
  },
  {
    id: "recreation",
    icon: faPersonRunning,
    colorCategory: "sports-court",
    categories: ["playground", "splash-pad", "sports-court", "skatepark"],
  },
  {
    id: "amenities",
    icon: faSignsPost,
    colorCategory: "bicycle-parking",
    categories: [
      "public-restroom",
      "bicycle-parking",
      "drinking-fountain",
      "picnic-seating",
    ],
  },
];
