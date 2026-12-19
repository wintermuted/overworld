import React from "react";
import "./WalkingDistance.scss";

/**
 * A walking route estimate to show in {@link WalkingDistance}.
 *
 * - `ready`: a route was found, `meters` long and taking `seconds` to walk.
 * - `unreachable`: there is no walking route.
 * - `uncertain`: no reliable estimate is available.
 */
export type WalkingDistanceEstimate =
  | { status: "ready"; meters: number; seconds: number }
  | { status: "unreachable" | "uncertain" };

/** Props for {@link WalkingDistance}. */
export interface WalkingDistanceProps {
  /**
   * Whether to show the walking estimate. Only the straight-line distance is
   * shown when `false`.
   */
  enabled: boolean;
  /** Whether the walking estimate is loading. Defaults to `false`. */
  loading?: boolean;
  /** The walking estimate. Shown as unavailable when left out. */
  estimate?: WalkingDistanceEstimate;
  /**
   * The formatted straight-line distance, shown unless a ready walking
   * estimate is.
   */
  straightLine: string;
  /** Formats a distance in meters for display. */
  formatDistance: (meters: number) => string;
}

/**
 * Shows the walking distance and time to a place, or the straight-line
 * distance when no walking estimate is available.
 */
export function WalkingDistance({
  enabled,
  loading = false,
  estimate,
  straightLine,
  formatDistance,
}: WalkingDistanceProps) {
  if (enabled && estimate?.status === "ready") {
    return (
      <span className="transit-simple-route-distance">
        <span>{formatDistance(estimate.meters)} walk</span>
        <small>
          {estimate.seconds < 60
            ? "Under 1 min"
            : `About ${Math.ceil(estimate.seconds / 60)} min`}
        </small>
      </span>
    );
  }
  return (
    <span className="transit-simple-route-distance">
      {enabled && (
        <span>
          {loading
            ? "Calculating walk..."
            : estimate?.status === "unreachable"
              ? "No walking route found"
              : "Walking distance unavailable"}
        </span>
      )}
      <small>{straightLine} (straight-line)</small>
    </span>
  );
}
