import {
  Badge,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CardText,
  CardTitle,
  RefreshAction,
} from "@wintermuted/ui-react";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
import type { Alert } from "@overworld/trimet-client";
import { useTimeDisplay } from "../TimeDisplay";
import type { UiTranslate } from "../timeUtils";
import { UserText } from "../UserText";
import type { AlertFeedState } from "./types";
import "./Alerts.scss";

/**
 * Returns a link to an alert's info page, or `null` if it has none. The
 * address reads left to right in every language.
 */
function getLink(alert: Alert) {
  if (!alert.info_link_url) {
    return null;
  }

  return (
    <a href={alert.info_link_url} dir="ltr" translate="no">
      {alert.info_link_url}
    </a>
  );
}

/**
 * Returns an alert's heading: its header text, or "No Service" with its ID
 * when it has none, prefixed with "System Alert" for system-wide alerts.
 */
function getHeader(alert: Alert, t: UiTranslate) {
  const title = alert.header_text ? (
    <UserText>{alert.header_text}</UserText>
  ) : (
    <span>
      <Trans
        t={t}
        i18nKey="alerts.noService"
        values={{ id: alert.id }}
        components={{ strong: <strong />, id: <span translate="no" /> }}
      />
    </span>
  );
  const systemAlert = alert.system_wide_flag ? (
    <strong>{t("alerts.systemAlert")}</strong>
  ) : null;
  return (
    <>
      <span>{systemAlert}</span>
      {title}
    </>
  );
}

/**
 * Returns an alert's start and end dates, or only its start date when it has
 * no end.
 */
function getDates(
  alert: Alert,
  formatDate: (timestamp: number) => string,
  t: UiTranslate,
) {
  const start = formatDate(alert.begin);
  const end = alert.end ? formatDate(alert.end) : undefined;

  return end
    ? t("alerts.dateRange", { start, end })
    : t("alerts.starting", { start });
}

/** Props for {@link StopAlertsCard}. */
export interface StopAlertsCardProps extends AlertFeedState {
  /** The alerts for the stop, or `undefined` if none have loaded. */
  alertsData: Alert[] | undefined;
  /** Called with a route ID to render the indicator shown for that route. */
  renderRouteIndicator: (routeId: number) => React.ReactNode;
}

/**
 * Returns the section's content: the loading content, or a card per alert
 * with an empty or error message as needed, followed by a refresh button.
 */
function getAlertsContent(
  {
    alertsData,
    loading,
    error,
    onRefresh,
    loadingContent,
    renderRouteIndicator,
  }: StopAlertsCardProps,
  formatDate: (timestamp: number) => string,
  t: UiTranslate,
) {
  const scopedAlerts = alertsData || [];
  if (loading && !alertsData) {
    return loadingContent;
  }

  return (
    <>
      {error && (
        <p role="alert">
          {alertsData !== undefined
            ? t("alerts.refreshFailed")
            : t("alerts.stopLoadFailed")}
        </p>
      )}
      {scopedAlerts.length ? (
        scopedAlerts.map((alert: Alert) => (
          <Card
            key={alert.id}
            style={{
              background: "var(--wm-color-warning-soft)",
              marginBottom: ".25rem",
            }}
          >
            <CardHeader>{getHeader(alert, t)}</CardHeader>
            <CardBody>
              <CardText>
                <UserText>{alert.desc}</UserText>
              </CardText>
              {getLink(alert)}
            </CardBody>
            {alert.route && (
              <CardBody>
                <CardTitle as="h4" className="transit-alert-title">
                  {t("alerts.impactedRoutes")}
                </CardTitle>
                {alert.route.map((route) => (
                  <React.Fragment key={route.route}>
                    {renderRouteIndicator(route.route)}
                  </React.Fragment>
                ))}
              </CardBody>
            )}
            {alert.location && (
              <CardBody>
                <CardTitle as="h4" className="transit-alert-title">
                  {t("alerts.impactedStops")}
                </CardTitle>
                {alert.location.map((location) => (
                  <span key={location.id}>
                    <Badge tone="info" translate="no">
                      {location.id}
                    </Badge>
                    <Trans
                      t={t}
                      i18nKey="alerts.stopLocation"
                      values={{ desc: location.desc, dir: location.dir }}
                      components={{
                        desc: <UserText />,
                        dir: <UserText />,
                      }}
                    />
                  </span>
                ))}
              </CardBody>
            )}
            <CardFooter style={{ color: "var(--wm-color-text-muted)" }}>
              {getDates(alert, formatDate, t)}
            </CardFooter>
          </Card>
        ))
      ) : !error ? (
        <p role="status">{t("alerts.noStopAlerts")}</p>
      ) : null}
      <RefreshAction
        size="sm"
        onRefresh={onRefresh}
        loading={loading}
        error={error}
        labels={{
          idle: t("alerts.refresh.idle"),
          loading: t("alerts.refresh.loading"),
          retry: t("alerts.refresh.retry"),
        }}
      />
    </>
  );
}

/**
 * Shows the alerts for a stop, with the routes and stops each one affects,
 * and lets the user refresh them.
 */
export function StopAlertsCard(props: StopAlertsCardProps) {
  const { t } = useTranslation("ui");
  const { formatDate } = useTimeDisplay();
  return (
    <div>
      <h3 className="transit-alerts-card-heading">{t("alerts.alerts")}</h3>
      <div>{getAlertsContent(props, formatDate, t)}</div>
    </div>
  );
}
