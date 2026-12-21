import { WalkingDistance as SharedWalkingDistance } from "@overworld/ui";
import { useFormatters } from "@overworld/i18n";
import React from "react";
import type { WalkingEstimate } from "../../../../api/mapbox/walking";

/**
 * Shows the walking distance and time to a place in the units the language
 * uses, or the straight-line distance when walking estimates are off or
 * unavailable.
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
  const { formatDistance } = useFormatters();
  return (
    <SharedWalkingDistance
      enabled={enabled}
      loading={loading}
      estimate={estimate}
      straightLine={straightLine}
      formatDistance={formatDistance}
    />
  );
}
