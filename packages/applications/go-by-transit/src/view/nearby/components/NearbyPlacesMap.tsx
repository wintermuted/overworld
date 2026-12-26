import React from "react";
import { useTranslation } from "react-i18next";
import { PlacesMap, type PlacesMapProps } from "@overworld/maps/places";
import { createPlaceIconImage } from "../util/mapbox/placeIcons";
import {
  placeCategoryName,
  placeCategorySingular,
  placeClusterTitle,
} from "../util/placeLabels";
import { placeName } from "../util/placeDataLabels";

export { placeFeatures } from "@overworld/maps/places";

/**
 * Shows {@link PlacesMap} with the app's place category icons, and category
 * names, cluster titles and names of unnamed places from the catalog.
 */
export default function NearbyPlacesMap(
  props: Omit<
    PlacesMapProps,
    "createIconImage" | "categoryName" | "clusterTitle" | "placeName"
  >,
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
      clusterTitle={(category, count) => placeClusterTitle(t, category, count)}
      placeName={(place) => placeName(t, place)}
    />
  );
}
