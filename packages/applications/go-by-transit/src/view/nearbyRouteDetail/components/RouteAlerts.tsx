import { RefreshAction } from "@wintermuted/ui-react";
import { UserText } from "@overworld/ui";
import _ from "lodash";
import React from "react";
import { useTranslation } from "react-i18next";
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
export default function RouteAlerts({
  id,
  alerts,
  loading,
  error,
  onRetry,
}: Props) {
  const { t } = useTranslation();
  const { t: tUi } = useTranslation("ui");
  const scopedAlerts = getAlertsForRoute(alerts || [], id);

  if (loading && !alerts) {
    return <p role="status">{t("nearbyStops.routeAlerts.loading")}</p>;
  }

  return (
    <div className="route-alerts-wrapper">
      <h2 className="transit-h3-style">
        {t("nearbyStops.routeAlerts.title", { id })}
      </h2>
      <RefreshAction
        size="sm"
        onRefresh={onRetry}
        loading={loading}
        error={error}
        labels={{
          idle: tUi("alerts.refresh.idle"),
          loading: tUi("alerts.refresh.loading"),
          retry: tUi("alerts.refresh.retry"),
        }}
      />
      {error && (
        <p role="alert">
          {alerts
            ? tUi("alerts.refreshFailed")
            : t("nearbyStops.routeAlerts.loadFailed")}
        </p>
      )}
      {scopedAlerts.length ? (
        <ul>
          {_.map(scopedAlerts, (alert) => (
            <li key={alert.id}>
              <UserText>{alert.desc || alert.header_text}</UserText>
            </li>
          ))}
        </ul>
      ) : !loading && !error ? (
        <p role="status">{t("nearbyStops.routeAlerts.empty")}</p>
      ) : null}
    </div>
  );
}
