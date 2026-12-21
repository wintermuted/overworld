import React from "react";
import { Trans, useTranslation } from "react-i18next";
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
  const { t } = useTranslation("ui");
  const distance = <span translate="no" />;
  if (enabled && estimate?.status === "ready") {
    return (
      <span className="transit-simple-route-distance">
        <span>
          <Trans
            t={t}
            i18nKey="walking.walk"
            values={{ distance: formatDistance(estimate.meters) }}
            components={{ distance }}
          />
        </span>
        <small>
          {estimate.seconds < 60
            ? t("walking.underOneMinute")
            : t("walking.aboutMinutes", {
                count: Math.ceil(estimate.seconds / 60),
              })}
        </small>
      </span>
    );
  }
  return (
    <span className="transit-simple-route-distance">
      {enabled && (
        <span>
          {loading
            ? t("walking.calculating")
            : estimate?.status === "unreachable"
              ? t("walking.noRoute")
              : t("walking.unavailable")}
        </span>
      )}
      <small>
        <Trans
          t={t}
          i18nKey="walking.straightLine"
          values={{ distance: straightLine }}
          components={{ distance }}
        />
      </small>
    </span>
  );
}
