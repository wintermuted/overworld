import React from "react";
import { ArrivalsTableLoadMore as SharedTable, type ArrivalsTableLoadMoreProps } from "@overworld/ui/transit";
import type { TrimetRoute } from "../../../api/trimet/interfaces/types";
import { formatArrivalDistance, renderArrivalRoute } from "./arrivalPresentation";

/** Props for {@link ArrivalsTableLoadMore}. */
type Props = Omit<ArrivalsTableLoadMoreProps, "formatDistance" | "renderRouteIndicator"> & {
  /**
   * Called when the user clicks a route indicator, with that arrival's route.
   * Currently not passed on to the shared table, so it is never called.
   */
  onRouteIndicatorClick?: (route: TrimetRoute) => void;
};

/**
 * Shows a stop's arrivals in a table that can load more rows, with distances
 * in miles and the Go By Transit route indicator.
 */
export default function ArrivalsTableLoadMore({ onRouteIndicatorClick, ...props }: Props) {
  return <SharedTable {...props} formatDistance={formatArrivalDistance} renderRouteIndicator={renderArrivalRoute} />;
}
