import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  RefreshAction,
} from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import { useTranslation } from "react-i18next";
import type { Alert as IAlert } from "@overworld/trimet-client";
import type { UiTranslate } from "../timeUtils";
import { UserText } from "../UserText";
import type { AlertFeedState } from "./types";
import "./Alerts.scss";

/** Props for {@link SystemAlertsCard}. */
export interface SystemAlertsCardProps extends AlertFeedState {
  /** The system-wide alerts to show, or `undefined` if none have loaded. */
  systemAlertsData: IAlert[] | undefined;
  /**
   * The level of the card's heading, which follows the headings before it on
   * the page. Each alert's heading is one level lower. Defaults to 2.
   */
  headingLevel?: 2 | 3;
}

/**
 * Returns the card's content: the loading content, or an alert box per system
 * alert with an empty or error message as needed, and a refresh button.
 */
function getSystemAlerts(
  {
    systemAlertsData,
    loading,
    error,
    onRefresh,
    loadingContent,
    headingLevel = 2,
  }: SystemAlertsCardProps,
  t: UiTranslate,
) {
  const AlertHeading = headingLevel === 2 ? "h3" : "h4";
  if (loading && !systemAlertsData) {
    return loadingContent;
  }

  return (
    <>
      {error && (
        <p role="alert">
          {systemAlertsData
            ? t("alerts.systemRefreshFailed")
            : t("alerts.systemLoadFailed")}
        </p>
      )}
      {systemAlertsData?.length ? (
        systemAlertsData.map((alert) => (
          <Alert key={alert.id} tone="warning">
            <AlertHeading className="transit-alert-title">
              <UserText>{alert.header_text}</UserText>
            </AlertHeading>
            {alert.desc && (
              <p>
                <UserText>{alert.desc}</UserText>
              </p>
            )}
            {alert.info_link_url && (
              <p style={{ marginBottom: 0 }}>
                <a href={alert.info_link_url}>{t("alerts.moreInfo")}</a>
              </p>
            )}
          </Alert>
        ))
      ) : !error ? (
        <p role="status">{t("alerts.noSystemAlerts")}</p>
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

/** Shows the system-wide service alerts and lets the user refresh them. */
export function SystemAlertsCard(props: SystemAlertsCardProps) {
  const { t } = useTranslation("ui");
  return (
    <Card>
      <CardHeader
        as={props.headingLevel === 3 ? "h3" : "h2"}
        className="transit-alerts-card-heading"
      >
        <FontAwesome name="bell" />
        {t("alerts.systemAlerts")}
      </CardHeader>
      <CardBody>{getSystemAlerts(props, t)}</CardBody>
    </Card>
  );
}
