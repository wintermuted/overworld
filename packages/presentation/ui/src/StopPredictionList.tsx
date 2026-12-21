import { Accordion, Button, ListGroup, ListItem } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import { Trans, useTranslation } from "react-i18next";
import { useTimeDisplay } from "./TimeDisplay";
import "./StopPredictionList.scss";

/** A stop and its predicted time in {@link StopPredictionList}. */
export interface StopPredictionItem {
  /** The unique key of the list item. */
  id: string;
  /** The stop's display name. */
  name: string;
  /** The stop ID shown next to the name. */
  stopId: string | number;
  /**
   * The predicted time, in milliseconds since the epoch (`at`), and whether it
   * is an estimate or the schedule (`kind`). `predictionLabel` is shown
   * instead when left out.
   */
  prediction?: { at: number; kind: "Estimated" | "Scheduled" };
  /** Text shown in place of a time when there is no `prediction`. */
  predictionLabel: string;
  /**
   * Whether the prediction is the last one received rather than a fresh one.
   * Defaults to `false`.
   */
  stale?: boolean;
  /** Content shown under the prediction, such as route badges. */
  routes?: React.ReactNode;
}

/** Props for {@link StopPredictionList}. */
export interface StopPredictionListProps {
  /** The stops to list, in display order. */
  stops: readonly StopPredictionItem[];
  /** Text shown above the list, such as when the predictions were updated. */
  updateNote?: React.ReactNode;
  /** Called when the user clicks refresh. No refresh button when left out. */
  onRefresh?: () => void;
  /** The text of the refresh button. Defaults to "Refresh". */
  refreshLabel?: string;
  /** Whether to show a loading message. Defaults to `false`. */
  loading?: boolean;
  /** An error message shown as an alert. Nothing is shown when left out. */
  error?: React.ReactNode;
  /** Messages shown above the list. Defaults to none. */
  notices?: readonly React.ReactNode[];
  /** The panel heading. Defaults to a map marker icon and "Stops". */
  title?: React.ReactNode;
  /** Content shown when there are no stops. Nothing is shown when left out. */
  emptyContent?: React.ReactNode;
  /**
   * The IANA time zone used when the user's time zone preference is
   * `"default"`. Defaults to `"America/Los_Angeles"`.
   */
  defaultTimezone?: string;
  /**
   * The current time, in milliseconds since the epoch. Predictions on another
   * day show their date. Defaults to the time of rendering.
   */
  now?: number;
}

/**
 * Shows a list of stops with their predicted times, plus loading, error and
 * refresh controls.
 */
export function StopPredictionList({
  stops,
  updateNote,
  onRefresh,
  refreshLabel,
  loading = false,
  error,
  notices = [],
  title,
  emptyContent,
  defaultTimezone = "America/Los_Angeles",
  now = Date.now(),
}: StopPredictionListProps) {
  const { t } = useTranslation("ui");
  const { formatTime, formatDay } = useTimeDisplay();
  const today = formatDay(now, defaultTimezone);
  return (
    <Accordion
      open
      className="transit-stop-panel ow-stop-prediction-list"
      title={
        title !== undefined ? (
          title
        ) : (
          <>
            <FontAwesome name="map-marker" aria-hidden="true" />{" "}
            {t("transit.stopPredictions.title")}
          </>
        )
      }
    >
      {(updateNote || onRefresh) && (
        <div className="transit-stop-prediction-status">
          <span className="transit-trip-note">{updateNote}</span>
          {onRefresh && (
            <Button variant="secondary" onClick={onRefresh}>
              {refreshLabel ?? t("transit.stopPredictions.refresh")}
            </Button>
          )}
        </div>
      )}
      {loading && (
        <p role="status" className="transit-stop-prediction-message">
          {t("transit.stopPredictions.loading")}
        </p>
      )}
      {error && (
        <p role="alert" className="transit-stop-prediction-message">
          {error}
        </p>
      )}
      {notices.map((notice, index) => (
        <p key={index} className="transit-stop-prediction-message">
          {notice}
        </p>
      ))}
      {!stops.length ? (
        emptyContent
      ) : (
        <ListGroup>
          {stops.map((stop) => {
            const day =
              stop.prediction && formatDay(stop.prediction.at, defaultTimezone);
            const status =
              stop.prediction?.kind === "Estimated"
                ? t("time.status.estimated")
                : t("time.status.scheduled");
            const kind = stop.stale
              ? t("transit.stopPredictions.lastReceived", { kind: status })
              : status;
            const components = {
              time: (
                <time
                  dateTime={
                    stop.prediction &&
                    new Date(stop.prediction.at).toISOString()
                  }
                  translate="no"
                />
              ),
              day: <span translate="no" />,
            };
            return (
              <ListItem key={stop.id}>
                <span translate="no">{stop.name}</span>
                <small className="ow-stop-prediction-id" translate="no">
                  {" "}
                  {t("transit.stopPredictions.stopId", { id: stop.stopId })}
                </small>
                <div className="transit-stop-prediction">
                  {stop.prediction ? (
                    day !== today ? (
                      <Trans
                        t={t}
                        i18nKey="transit.stopPredictions.timeOnDay"
                        values={{
                          time: formatTime(stop.prediction.at, defaultTimezone),
                          day,
                          kind,
                        }}
                        components={components}
                      />
                    ) : (
                      <Trans
                        t={t}
                        i18nKey="transit.stopPredictions.time"
                        values={{
                          time: formatTime(stop.prediction.at, defaultTimezone),
                          kind,
                        }}
                        components={components}
                      />
                    )
                  ) : (
                    stop.predictionLabel
                  )}
                </div>
                {stop.routes}
              </ListItem>
            );
          })}
        </ListGroup>
      )}
    </Accordion>
  );
}
