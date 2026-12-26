import React from "react";
import { useTranslation } from "react-i18next";
import { useFormatters } from "@overworld/i18n";
import { ContextOverlayMap } from "@overworld/maps/places";
import {
  contextFeatureName,
  contextFeatureNote,
} from "../util/placeDataLabels";

export { contextSource } from "@overworld/maps/places";

/**
 * Shows {@link ContextOverlayMap} with feature names and notes from the
 * catalog.
 */
export default function NearbyContextMap(
  props: Omit<
    React.ComponentProps<typeof ContextOverlayMap>,
    "featureName" | "featureNote"
  >,
) {
  const { t } = useTranslation();
  const { formatDate } = useFormatters();
  return (
    <ContextOverlayMap
      {...props}
      featureName={(category) => contextFeatureName(t, category, {}).text}
      featureNote={(category) => contextFeatureNote(t, formatDate, category)}
    />
  );
}
