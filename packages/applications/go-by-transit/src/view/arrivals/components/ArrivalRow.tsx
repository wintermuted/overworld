import React from "react";
import {
  ArrivalRow as SharedArrivalRow,
  type ArrivalRowProps,
} from "@overworld/ui/transit";
import type { TrimetRoute } from "../../../api/trimet/interfaces/types";
import { renderArrivalRoute, useArrivalDistance } from "./arrivalPresentation";

/** Props for {@link ArrivalRow}. */
type Props = Omit<
  ArrivalRowProps,
  "formatDistance" | "renderRouteIndicator"
> & {
  /**
   * Called when the user clicks the route indicator, with the arrival's route.
   * Currently not passed on to the shared row, so it is never called.
   */
  onRouteIndicatorClick: (route: TrimetRoute) => void;
};

/**
 * Shows one arrival as a table row, with distances in the locale's units and
 * the Go By Transit route indicator.
 */
export default function ArrivalRow({ onRouteIndicatorClick, ...props }: Props) {
  const formatDistance = useArrivalDistance();
  return (
    <SharedArrivalRow
      {...props}
      formatDistance={formatDistance}
      renderRouteIndicator={renderArrivalRoute}
    />
  );
}
