import React from "react";
import { TrimetRoute } from "../../../api/trimet/interfaces/types";
import { useStopArrivals } from "../../../state/arrivals/ArrivalsProvider";
import StopComponent from "../components/StopComponent";

/** Props for {@link StopContainer}. */
interface Props {
  /** The stop's ID. */
  locationId: number;
  /** Whether to load and show the stop's arrivals. */
  showArrivals: boolean;
  /** Called when the user clicks a route, with that route. */
  onRouteIndicatorClick?: (route: TrimetRoute) => void;
}

/** Shows a stop with its arrivals, loaded from the arrivals provider. */
export default function StopContainer(props: Props) {
  const state = useStopArrivals(props.locationId, props.showArrivals);
  return <StopComponent {...props} {...state} />;
}
