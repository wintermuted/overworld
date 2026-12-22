import React from "react";
import {
  ArrivalRow as SharedArrivalRow,
  type ArrivalRowProps,
} from "@overworld/ui/transit";

import { renderArrivalRoute, useArrivalDistance } from "./arrivalPresentation";

/** Props for {@link ArrivalRow}. */
type Props = Omit<ArrivalRowProps, "formatDistance" | "renderRouteIndicator">;

/**
 * Shows one arrival as a table row, with distances in the locale's units and
 * the Go By Transit route indicator.
 */
export default function ArrivalRow(props: Props) {
  const formatDistance = useArrivalDistance();
  return (
    <SharedArrivalRow
      {...props}
      formatDistance={formatDistance}
      renderRouteIndicator={renderArrivalRoute}
    />
  );
}
