import React from "react";
import { Arrival } from "../../../api/trimet/interfaces/arrivals";
import ArrivalRow from "../../arrivals/components/ArrivalRow";
import Loading from "../../loading/Loading";

/** Props for {@link StopLocationView}. */
interface Props {
  /** The TriMet location ID of the stop. Currently unused. */
  locationId?: number;
  /** The arrival to show. Shows a spinner if it is missing. */
  arrival: Arrival;
}

/** Shows one arrival at a stop as a table row. */
export default class StopLocationView extends React.Component<Props> {
  /** Shows the arrival, or a spinner if there is none. */
  public render() {
    const { arrival } = this.props;

    if (!arrival) {
      return <Loading />;
    }

    return (
      <ArrivalRow
        scheduled={arrival.scheduled}
        estimated={arrival.estimated}
        feet={arrival.feet}
        routeId={arrival.route}
        shortSign={arrival.shortSign}
        now={Date.now()}
        onRouteIndicatorClick={undefined}
      />
    );
  }
}
