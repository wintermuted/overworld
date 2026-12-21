import React from "react";
import { useTranslation } from "react-i18next";
import { PlacesMap, type PlacesMapProps } from "@overworld/maps/places";
import { createPlaceIconImage } from "../util/mapbox/placeIcons";
import { placeCategoryName, placeCategorySingular } from "../util/placeLabels";

export { placeFeatures } from "@overworld/maps/places";

/**
 * Shows {@link PlacesMap} with the app's place category icons and category
 * names from the catalog.
 */
export default function NearbyPlacesMap(
  props: Omit<PlacesMapProps, "createIconImage" | "categoryName">,
) {
  const { t } = useTranslation();
  return (
    <PlacesMap
      {...props}
      createIconImage={createPlaceIconImage}
      categoryName={(category, form) =>
        form === "plural"
          ? placeCategoryName(t, category)
          : placeCategorySingular(t, category)
      }
    />
  );
}
