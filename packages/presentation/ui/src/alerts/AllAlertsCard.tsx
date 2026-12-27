import {
  Accordion,
  Badge,
  Card,
  CardBody,
  CardHeader,
  RefreshAction,
  Table,
} from "@wintermuted/ui-react";
import React, { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import type {
  Alert,
  AlertLocation,
  RouteConfigRoute,
} from "@overworld/trimet-client";
import { useTimeDisplay } from "../TimeDisplay";
import { UserText } from "../UserText";
import type { UiTranslate } from "../timeUtils";
import type { AlertFeedState } from "./types";
import "./Alerts.scss";

/** Returns a table of the stops an alert closes, with a link for each stop. */
function getStopClosureTable(
  locations: AlertLocation[],
  renderLink: AllAlertsCardProps["renderStopLink"],
  t: UiTranslate,
) {
  return (
    <Table responsive={true} aria-label={t("alerts.table.closedStops")}>
      <thead>
        <tr>
          <th>{t("alerts.table.stopId")}</th>
          <th>{t("alerts.table.description")}</th>
          <th>{t("alerts.table.direction")}</th>
        </tr>
      </thead>
      <tbody>
        {locations.map((loc) => {
          return (
            <tr key={loc.id}>
              <td>{renderLink(loc.id)}</td>
              <td>
                <UserText>{loc.desc}</UserText>
              </td>
              <td>
                <UserText>{loc.dir}</UserText>
              </td>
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
  t: UiTranslate,
) {
  return (
    <Table responsive={true} aria-label={t("alerts.table.affectedRoutes")}>
      <thead>
        <tr>
          <th>{t("alerts.table.routeId")}</th>
          <th>{t("alerts.table.description")}</th>
        </tr>
      </thead>
      <tbody>
        {routes.map((route) => {
          return (
            <tr key={route.id}>
              <td>{renderLink(route.id)}</td>
              <td>
                <UserText>{route.desc}</UserText>
              </td>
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
      <Badge tone="info" key={route.id} translate="no">
        {route.id}
      </Badge>
    );
  });
}

/**
 * Returns an alert's start and end dates for its heading. The end date reads
 * "Unknown" when the alert has no end.
 */
function getHeader(
  alert: Alert,
  formatDate: (timestamp: number) => string,
  t: UiTranslate,
) {
  const start = formatDate(alert.begin);
  const end = alert.end ? formatDate(alert.end) : undefined;

  return end
    ? t("alerts.dateRange", { start, end })
    : t("alerts.dateRangeNoEnd", { start });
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
 * message, or one accordion per alert, along with a refresh button. Only the
 * alert whose ID is `openId` starts open.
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
  openId: Alert["id"] | undefined,
  formatDate: (timestamp: number) => string,
  t: UiTranslate,
) {
  if (loading && !alertsData) {
    return loadingContent;
  }
  const refreshLabels = {
    idle: t("alerts.refresh.idle"),
    loading: t("alerts.refresh.loading"),
    retry: t("alerts.refresh.retry"),
  };
  if (!alertsData?.length) {
    return (
      <>
        {error && (
          <p role="alert">
            {alertsData !== undefined
              ? t("alerts.refreshFailed")
              : t("alerts.loadFailed")}
          </p>
        )}
        {!error && <p role="status">{t("alerts.noRouteOrStopAlerts")}</p>}
        <RefreshAction
          size="sm"
          onRefresh={onRefresh}
          loading={loading}
          error={error}
          labels={refreshLabels}
        />
      </>
    );
  }

  return (
    <div>
      {error && <p role="alert">{t("alerts.refreshFailed")}</p>}
      <RefreshAction
        size="sm"
        onRefresh={onRefresh}
        loading={loading}
        error={error}
        labels={refreshLabels}
      />
      {alertsData &&
        alertsData.map((alert) => {
          return (
            <Accordion
              key={alert.id}
              open={alert.id === openId}
              title={
                <span className="transit-alert-heading">
                  {alert.location && (
                    <Badge tone="warning">{t("alerts.stopClosure")}</Badge>
                  )}
                  {alert.route && getImpactedRoutes(alert.route)}
                  <span>
                    <Trans
                      t={t}
                      i18nKey="alerts.heading"
                      values={{ id: alert.id, text: alert.header_text }}
                      components={{
                        id: <span translate="no" />,
                        text: <UserText />,
                      }}
                    />
                  </span>
                  <small>{getHeader(alert, formatDate, t)}</small>
                </span>
              }
            >
              <UserText>{alert.desc}</UserText>
              <br />
              {alert.location &&
                getStopClosureTable(alert.location, renderStopLink, t)}
              {alert.route &&
                getRouteAlertTable(alert.route, renderRouteLink, t)}
            </Accordion>
          );
        })}
    </div>
  );
}

/**
 * Shows every route and stop alert as an accordion, with the affected routes
 * and closed stops, and lets the user refresh the list. The first alert starts
 * open.
 */
function AllAlertsCard(props: AllAlertsCardProps) {
  const { t } = useTranslation("ui");
  const { formatDate } = useTimeDisplay();
  // Remember which alert was first, so a refresh that adds or reorders alerts
  // neither closes it nor opens another.
  const [openId, setOpenId] = useState<Alert["id"]>();
  const first = props.alertsData?.[0];
  if (openId === undefined && first) setOpenId(first.id);
  return (
    <Card>
      <CardHeader>{t("alerts.routeAndStopAlerts")}</CardHeader>
      <CardBody>{getAlertsAccordion(props, openId, formatDate, t)}</CardBody>
    </Card>
  );
}

export default AllAlertsCard;
