import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  RefreshAction,
} from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import type { Alert as IAlert } from "@overworld/trimet-client";
import type { AlertFeedState } from "./types";

/** Props for {@link SystemAlertsCard}. */
export interface SystemAlertsCardProps extends AlertFeedState {
  /** The system-wide alerts to show, or `undefined` if none have loaded. */
  systemAlertsData: IAlert[] | undefined;
}

/**
 * Returns the card's content: the loading content, or an alert box per system
 * alert with an empty or error message as needed, and a refresh button.
 */
function getSystemAlerts({
  systemAlertsData,
  loading,
  error,
  onRefresh,
  loadingContent,
}: SystemAlertsCardProps) {
  if (loading && !systemAlertsData) {
    return loadingContent;
  }

  return (
    <>
      {error && (
        <p role="alert">
          {systemAlertsData
            ? "Could not refresh system alerts. Showing the last received alerts."
            : "Could not load system alerts. Try again."}
        </p>
      )}
      {systemAlertsData?.length ? (
        systemAlertsData.map((alert) => (
          <Alert key={alert.id} tone="warning">
            <h3>{alert.header_text}</h3>
            {alert.desc && <p>{alert.desc}</p>}
            {alert.info_link_url && (
              <p style={{ marginBottom: 0 }}>
                <a href={alert.info_link_url}>More Info</a>
              </p>
            )}
          </Alert>
        ))
      ) : !error ? (
        <p role="status">No system alerts right now.</p>
      ) : null}
      <RefreshAction
        size="sm"
        onRefresh={onRefresh}
        loading={loading}
        error={error}
        labels={{
          idle: "Refresh",
          loading: "Refreshing...",
          retry: "Try again",
        }}
      />
    </>
  );
}

/** Shows the system-wide service alerts and lets the user refresh them. */
export function SystemAlertsCard(props: SystemAlertsCardProps) {
  return (
    <Card>
      <CardHeader as="h5">
        <FontAwesome name="bell" />
        System Alerts
      </CardHeader>
      <CardBody>{getSystemAlerts(props)}</CardBody>
    </Card>
  );
}
