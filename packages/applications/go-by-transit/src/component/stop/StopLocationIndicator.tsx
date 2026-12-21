import { StopLocationIndicator as Indicator } from "@overworld/ui/transit";
import React from "react";
import { Link } from "react-router-dom";

/** Props for {@link StopLocationIndicator}. */
interface Props {
  /** The TriMet stop location ID. */
  locationId: number;
  /**
   * Whether to link to the stop's page in the Nearby view instead of its
   * standalone stop page. Defaults to the standalone page.
   */
  nearbyStops?: boolean;
}

/** Shows a stop's ID badge, linked to the stop's page. */
export default function StopLocationIndicator({
  locationId,
  nearbyStops,
}: Props) {
  const route = nearbyStops
    ? `/nearby/stops/${locationId}`
    : `/stop/${locationId}`;

  return (
    <Link to={route}>
      <Indicator locationId={locationId} />
    </Link>
  );
}
