import { Select } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";

/** Props for {@link SearchRadiusSelection}. */
export interface SearchRadiusSelectionParams {
  /** The selected search radius, in feet. */
  radiusSize: number;
  /** Called when the user picks a different radius. */
  handleRadiusSelectionChange: React.ChangeEventHandler<HTMLSelectElement>;
  /**
   * Whether to show the compact map-control style with an icon and a hidden
   * label. Defaults to `false`.
   */
  compact?: boolean;
}

/** Lets the user choose the radius, in feet, to search for nearby stops. */
export function SearchRadiusSelection({
  radiusSize,
  handleRadiusSelectionChange,
  compact = false
}: SearchRadiusSelectionParams) {
  const options = [250, 500, 750, 1000, 1500, 2000, 2500, 5000];
  return (
    <label className={compact ? "transit-map-radius" : undefined} htmlFor="nearby-search-radius">
      {compact && <FontAwesome name="bullseye" aria-hidden="true" />}
      {compact && <span className="wm-sr-only">Search radius</span>}
      <Select
        id="nearby-search-radius"
        aria-label={compact ? "Search radius" : undefined}
        className={compact ? "transit-map-radius-select" : undefined}
        value={radiusSize}
        onChange={handleRadiusSelectionChange}
      >
        {options.map(option => (
          <option key={option} value={option}>
            {option.toLocaleString("en-US")} ft
          </option>
        ))}
      </Select>
    </label>
  );
}
