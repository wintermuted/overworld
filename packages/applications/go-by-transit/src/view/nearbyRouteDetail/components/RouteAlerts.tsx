import { RefreshAction } from "@wintermuted/ui-react";
import _ from "lodash";
import React from "react";
import { getAlertsForRoute } from "../../../api/trimet/alertScopes";
import { Alert } from "../../../api/trimet/interfaces/alertsData";
import "./NearbyRouteDetail.scss";

/** Props for {@link RouteAlerts}. */
interface Props {
  /** The route number. */
  id: number;
  /**
   * The service alerts. Only those for the route are shown. `undefined` while
   * none have been received.
   */
  alerts: Alert[];
  /** Whether alerts are loading. */
  loading: boolean;
  /** Whether loading alerts failed. */
  error: boolean;
  /** Called when the user asks to reload the alerts. */
  onRetry: () => void;
}

/**
 * Shows the service alerts for a route, with a button to refresh them and
 * loading and error messages.
 */
export default class RouteAlerts extends React.Component<Props> {
  /** Shows the alerts, or a loading message before any are received. */
  public render() {
    const { id, alerts, loading, error, onRetry } = this.props;
    const scopedAlerts = getAlertsForRoute(alerts || [], id);

    if (loading && !alerts) {
      return <p role="status">Loading route alerts...</p>;
    }

    return (
      <div className="route-alerts-wrapper">
        <h3>Route {id} alerts</h3>
        <RefreshAction
          size="sm"
          onRefresh={onRetry}
          loading={loading}
          error={error}
          labels={{
            idle: "Refresh",
            loading: "Refreshing...",
            retry: "Try again",
          }}
        />
        {error && (
          <p role="alert">
            {alerts
              ? "Could not refresh alerts. Showing the last received alerts."
              : "Could not load alerts for this route. Try again."}
          </p>
        )}
        {scopedAlerts.length ? (
          <ul>
            {_.map(scopedAlerts, (alert) => (
              <li key={alert.id}>{alert.desc || alert.header_text}</li>
            ))}
          </ul>
        ) : !loading && !error ? (
          <p role="status">No active alerts for this route.</p>
        ) : null}
      </div>
    );
  }
}
