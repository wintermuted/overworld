import { WalkingDistance as SharedWalkingDistance } from "@overworld/ui";
import React from "react";
import type { WalkingEstimate } from "../../../../api/mapbox/walking";

/** Formats a distance in meters as feet, or as miles from one mile up. */
function formatWalkingDistance(meters: number) {
  const feet = meters * 3.28084;
  return feet < 5280
    ? `${Math.round(feet)} ft`
    : `${(feet / 5280).toFixed(1)} mi`;
}

/**
 * Shows the walking distance and time to a place in feet or miles, or the
 * straight-line distance when walking estimates are off or unavailable.
 *
 * Set `enabled` when walking estimates are turned on, `loading` while one is
 * being fetched, `estimate` to the result, and `straightLine` to the
 * formatted straight-line distance.
 */
export function WalkingDistance({
  enabled,
  loading = false,
  estimate,
  straightLine,
}: {
  enabled: boolean;
  loading?: boolean;
  estimate?: WalkingEstimate;
  straightLine: string;
}) {
  return (
    <SharedWalkingDistance
      enabled={enabled}
      loading={loading}
      estimate={estimate}
      straightLine={straightLine}
      formatDistance={formatWalkingDistance}
    />
  );
}
