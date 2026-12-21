import React from "react";
import { RouteIndicator as Indicator } from "@overworld/ui/transit";
import { Link } from "react-router-dom";
import { ROUTE_DISPLAY } from "../../api/trimet/constants";
import { TrimetRoute } from "../../api/trimet/interfaces/types";
import "./RouteIndicator.scss";

/** Props for {@link RouteIndicator}. */
interface Props {
  /** The TriMet route number to show. */
  routeId: number;
  /** Not used. */
  route?: TrimetRoute;
  /** Whether to add "Bus" after a bus route's number. */
  verbose?: boolean;
  /** Not used. */
  routeColor?: string;
  /** Whether the indicator links to the route's page. Defaults to `true`. */
  linked?: boolean;
}

/** Shows a route's badge, linked to the route's page unless `linked` is off. */
export default function RouteIndicator({
  routeId,
  verbose,
  linked = true,
}: Props) {
  const display = (
    <Indicator
      routeId={routeId}
      routeLabel={ROUTE_DISPLAY[routeId]}
      verbose={verbose}
    />
  );
  if (!linked) {
    return <>{display}</>;
  }
  return (
    <Link to={`/lines/${routeId}`} className="transit-route-link">
      {display}
    </Link>
  );
}
