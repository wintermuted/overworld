import React from "react";
import { useTranslation } from "react-i18next";
import { ContextOverlayMap } from "@overworld/maps/places";
import { contextOverlayName } from "../util/placeLabels";

export { contextSource } from "@overworld/maps/places";

/**
 * Shows {@link ContextOverlayMap} with overlay names from the catalog.
 */
export default function NearbyContextMap(
  props: Omit<React.ComponentProps<typeof ContextOverlayMap>, "overlayName">,
) {
  const { t } = useTranslation();
  return (
    <ContextOverlayMap
      {...props}
      overlayName={(category) => contextOverlayName(t, category)}
    />
  );
}
