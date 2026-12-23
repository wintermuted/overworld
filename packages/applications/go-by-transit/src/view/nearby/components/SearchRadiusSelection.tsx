import { Select } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import { useTranslation } from "react-i18next";
import { RADIUS_CHOICES, useDistanceChoices } from "../util/distanceChoices";

/** Props for {@link SearchRadiusSelection}. */
export interface SearchRadiusSelectionParams {
  /** The selected search radius, in feet: one of {@link RADIUS_CHOICES}. */
  radiusSize: number;
  /** Called when the user picks a different radius. */
  handleRadiusSelectionChange: React.ChangeEventHandler<HTMLSelectElement>;
  /**
   * Whether to show the compact map-control style with an icon and a hidden
   * label. Defaults to `false`.
   */
  compact?: boolean;
}

/**
 * Lets the user choose the radius to search for nearby stops, in the units the
 * app's language uses: feet, or meters and kilometers.
 */
export function SearchRadiusSelection({
  radiusSize,
  handleRadiusSelectionChange,
  compact = false,
}: SearchRadiusSelectionParams) {
  const { t } = useTranslation();
  const options = useDistanceChoices(RADIUS_CHOICES);
  return (
    <label
      className={compact ? "transit-map-radius" : undefined}
      htmlFor="nearby-search-radius"
    >
      {compact && <FontAwesome name="bullseye" aria-hidden="true" />}
      {compact && (
        <span className="wm-sr-only">{t("nearbyPlaces.radius.label")}</span>
      )}
      <Select
        id="nearby-search-radius"
        aria-label={compact ? t("nearbyPlaces.radius.label") : undefined}
        className={compact ? "transit-map-radius-select" : undefined}
        value={radiusSize}
        onChange={handleRadiusSelectionChange}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </label>
  );
}
