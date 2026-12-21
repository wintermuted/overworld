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
function getSystemAlerts(
  {
    systemAlertsData,
    loading,
    error,
    onRefresh,
    loadingContent,
  }: SystemAlertsCardProps,
  t: UiTranslate,
) {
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
            <h3 translate="no">{alert.header_text}</h3>
            {alert.desc && <p translate="no">{alert.desc}</p>}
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
      <CardHeader as="h5">
        <FontAwesome name="bell" />
        {t("alerts.systemAlerts")}
      </CardHeader>
      <CardBody>{getSystemAlerts(props, t)}</CardBody>
    </Card>
  );
}
