import React, { useCallback } from "react";
import { Button } from "@wintermuted/ui-react";
import { PlannerPaths, type PlannerPathRequest, type PlannerPathsProps } from "@overworld/maps/planner";
import type { TripCorridor } from "@overworld/places/discovery";
import type { PlannerRouteColors } from "../../../api/trimet/plannerRouteColors";
import { loadPlannerPaths } from "../util/mapbox/plannerPaths";

/** Props for {@link NearbyPlannerPaths}. */
type Props = Omit<PlannerPathsProps, "loadPaths" | "renderStatus"> & {
  /**
   * The colors to draw each transit route's legs in. When left out, transit
   * legs use the default planner colors.
   */
  routeColors?: PlannerRouteColors;
  /**
   * Called when the user asks for places along the selected trip, with the
   * trip's mapped lines and whether some of its geometry is missing. When
   * left out, the "Places along this trip" button is hidden.
   */
  onDiscoverPlaces?: (corridor: Pick<TripCorridor, "lines" | "incomplete">) => void;
};

/**
 * Draws the trip planner's itinerary paths on the map, and shows path errors
 * and a button to find places along the selected trip.
 */
export default function NearbyPlannerPaths({ routeColors, onDiscoverPlaces, ...props }: Props) {
  const loadPaths = useCallback<PlannerPathRequest>(
    (itineraries, signal, walking) => loadPlannerPaths(itineraries, signal, walking, routeColors),
    [routeColors],
  );
  return <PlannerPaths {...props} loadPaths={loadPaths} renderStatus={({ mapError, selectedPaths, incomplete }) => <>
    {mapError && <small role="alert">Trip paths could not be displayed.</small>}
    {onDiscoverPlaces && props.selected >= 0 && <div className="transit-planner-places">
      <Button size="sm" variant="secondary" disabled={!selectedPaths.length} onClick={() => onDiscoverPlaces({
        lines: selectedPaths.flatMap(({ geometry }) => geometry.type === "LineString" ? [geometry.coordinates] : geometry.coordinates),
        incomplete,
      })}>Places along this trip</Button>
      {!selectedPaths.length && <p role="status">Mapped trip geometry is not available yet. Walking-only trips need walking routes enabled.</p>}
    </div>}
  </>} />;
}
