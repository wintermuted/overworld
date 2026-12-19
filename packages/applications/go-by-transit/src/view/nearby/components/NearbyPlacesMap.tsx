import React from "react";
import { PlacesMap, type PlacesMapProps } from "@overworld/maps/places";
import { createPlaceIconImage } from "../util/mapbox/placeIcons";

export { placeFeatures } from "@overworld/maps/places";

/** Shows {@link PlacesMap} with the app's place category icons. */
export default function NearbyPlacesMap(props: Omit<PlacesMapProps, "createIconImage">) {
  return <PlacesMap {...props} createIconImage={createPlaceIconImage} />;
}
