import React from "react";
import { Arrival } from "../../../api/trimet/interfaces/arrivals";
import {
  StopLocation,
  TrimetRoute,
} from "../../../api/trimet/interfaces/types";
import "../Arrivals.css";
import ArrivalsTableLoadMore from "./ArrivalsTableLoadMore";

/** Props for {@link ArrivalsComponent}. */
interface Props {
  /** Whether arrivals are being fetched. */
  loading: boolean;
  /** The TriMet stop ID the arrivals are for. Not used when rendering. */
  locationId: number;
  /** The arrivals to show. `undefined` until they have loaded. */
  arrivals?: Arrival[];
  /**
   * The error from fetching arrivals. When set, the "No arrivals available."
   * message is hidden.
   */
  error?: string;
  /** Whether to show the arrivals and their status messages. */
  showArrivals: boolean;
  /** The current time, in milliseconds since the epoch. */
  now: number;
  /** The stop the arrivals are for. */
  stopLocation?: StopLocation;
  /**
   * Called when the user clicks a route indicator, with that arrival's route.
   */
  onRouteIndicatorClick?: (route: TrimetRoute) => void;
}

/**
 * Shows a stop's arrivals table, or a loading or "No arrivals available."
 * message.
 */
export default class ArrivalsComponent extends React.Component<Props> {
  /** Renders the arrivals table or the matching status message. */
  public render() {
    const {
      arrivals,
      loading = true,
      showArrivals = true,
      now,
      onRouteIndicatorClick,
      stopLocation,
    } = this.props;

    return (
      <div className="arrivals-wrapper">
        {loading && showArrivals && !arrivals && (
          <p role="status">Loading arrivals...</p>
        )}
        {!loading &&
          !this.props.error &&
          showArrivals &&
          arrivals?.length === 0 && (
            <p className="no-arrivals">No arrivals available.</p>
          )}
        {showArrivals && arrivals && arrivals.length > 0 && (
          <ArrivalsTableLoadMore
            arrivals={arrivals}
            loading={loading}
            now={now}
            onRouteIndicatorClick={onRouteIndicatorClick}
            stopLocation={stopLocation}
          />
        )}
      </div>
    );
  }
}
