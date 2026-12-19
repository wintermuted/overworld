import {
  Accordion,
  Badge,
  Card,
  CardBody,
  CardHeader,
  RefreshAction,
  Table,
} from "@wintermuted/ui-react";
import React from "react";
import type {
  Alert,
  AlertLocation,
  RouteConfigRoute,
} from "@overworld/trimet-client";
import { useTimeDisplay } from "../TimeDisplay";
import type { AlertFeedState } from "./types";
import "./Alerts.scss";

/** Returns a table of the stops an alert closes, with a link for each stop. */
function getStopClosureTable(
  locations: AlertLocation[],
  renderLink: AllAlertsCardProps["renderStopLink"],
) {
  return (
    <Table responsive={true}>
      <thead>
        <tr>
          <th>Stop ID</th>
          <th>Desc</th>
          <th>Direction</th>
        </tr>
      </thead>
      <tbody>
        {locations.map((loc) => {
          return (
            <tr key={loc.id}>
              <td>{renderLink(loc.id)}</td>
              <td>{loc.desc}</td>
              <td>{loc.dir}</td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}

/** Returns a table of the routes an alert affects, with a link for each. */
function getRouteAlertTable(
  routes: RouteConfigRoute[],
  renderLink: AllAlertsCardProps["renderRouteLink"],
) {
  return (
    <Table responsive={true}>
      <thead>
        <tr>
          <th>Route ID</th>
          <th>Desc</th>
        </tr>
      </thead>
      <tbody>
        {routes.map((route) => {
          return (
            <tr key={route.id}>
              <td>{renderLink(route.id)}</td>
              <td>{route.desc}</td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}

/** Returns a badge with the ID of each route an alert affects. */
function getImpactedRoutes(routes: RouteConfigRoute[]) {
  return routes.map((route) => {
    return (
      <Badge tone="info" key={route.id}>
        {route.id}
      </Badge>
    );
  });
}

/**
 * Returns an alert's start and end dates for its heading. The end date reads
 * "Unknown" when the alert has no end.
 */
function getHeader(alert: Alert, formatDate: (timestamp: number) => string) {
  const startDate = formatDate(alert.begin);
  const endDate = alert.end ? formatDate(alert.end) : undefined;

  return (
    <>
      {startDate} to {endDate ? endDate : "Unknown"}
    </>
  );
}

/** Props for {@link AllAlertsCard}. */
export interface AllAlertsCardProps extends AlertFeedState {
  /** The route and stop alerts to show, or `undefined` if none have loaded. */
  alertsData: Alert[] | undefined;
  /** Called with a stop ID to render the link shown for that stop. */
  renderStopLink: (stopId: number) => React.ReactNode;
  /** Called with a route ID to render the link shown for that route. */
  renderRouteLink: (routeId: number) => React.ReactNode;
}

/**
 * Returns the card's content: the loading content, an empty or error
 * message, or one accordion per alert, along with a refresh button.
 */
function getAlertsAccordion(
  {
    alertsData,
    loading,
    error,
    onRefresh,
    loadingContent,
    renderStopLink,
    renderRouteLink,
  }: AllAlertsCardProps,
  formatDate: (timestamp: number) => string,
) {
  if (loading && !alertsData) {
    return loadingContent;
  }
  if (!alertsData?.length) {
    return (
      <>
        {error && (
          <p role="alert">
            {alertsData !== undefined
              ? "Could not refresh alerts. Showing the last received alerts."
              : "Could not load alerts. Try again."}
          </p>
        )}
        {!error && <p role="status">No route or stop alerts right now.</p>}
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

  return (
    <div>
      {error && (
        <p role="alert">
          Could not refresh alerts. Showing the last received alerts.
        </p>
      )}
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
      {alertsData &&
        alertsData.map((alert) => {
          return (
            <Accordion
              key={alert.id}
              open={String(alert.id) === "0"}
              title={
                <span className="transit-alert-heading">
                  {alert.location && <Badge tone="warning">Stop Closure</Badge>}
                  {alert.route && getImpactedRoutes(alert.route)}
                  <span>
                    {alert.id} - {alert.header_text}
                  </span>
                  <small>{getHeader(alert, formatDate)}</small>
                </span>
              }
            >
              {alert.desc}
              <br />
              {alert.location &&
                getStopClosureTable(alert.location, renderStopLink)}
              {alert.route && getRouteAlertTable(alert.route, renderRouteLink)}
            </Accordion>
          );
        })}
    </div>
  );
}

/**
 * Shows every route and stop alert as an accordion, with the affected routes
 * and closed stops, and lets the user refresh the list.
 */
function AllAlertsCard(props: AllAlertsCardProps) {
  const { formatDate } = useTimeDisplay();
  return (
    <Card>
      <CardHeader>Route & Stop Alerts</CardHeader>
      <CardBody>{getAlertsAccordion(props, formatDate)}</CardBody>
    </Card>
  );
}

export default AllAlertsCard;
