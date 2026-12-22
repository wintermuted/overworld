import React from "react";
import {
  ArrivalsTableLoadMore as SharedTable,
  type ArrivalsTableLoadMoreProps,
} from "@overworld/ui/transit";

import { renderArrivalRoute, useArrivalDistance } from "./arrivalPresentation";

/** Props for {@link ArrivalsTableLoadMore}. */
type Props = Omit<
  ArrivalsTableLoadMoreProps,
  "formatDistance" | "renderRouteIndicator"
>;

/**
 * Shows a stop's arrivals in a table that can load more rows, with distances
 * in the locale's units and the Go By Transit route indicator.
 */
export default function ArrivalsTableLoadMore(props: Props) {
  const formatDistance = useArrivalDistance();
  return (
    <SharedTable
      {...props}
      formatDistance={formatDistance}
      renderRouteIndicator={renderArrivalRoute}
    />
  );
}
