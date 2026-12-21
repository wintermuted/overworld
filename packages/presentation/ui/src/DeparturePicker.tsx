import { Accordion, ListGroup, ListItem } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import { Trans, useTranslation } from "react-i18next";
import { useTimeDisplay } from "./TimeDisplay";
import TimeDiffBadge from "./TimeDiffBadge";
import "./DeparturePicker.scss";

/** A departure the user can pick in {@link DeparturePicker}. */
export interface DepartureOption {
  /** The unique ID of the departure. */
  id: string;
  /**
   * The estimated departure time, in milliseconds since the epoch, or `0` when
   * there is no estimate.
   */
  estimated: number;
  /** The scheduled departure time, in milliseconds since the epoch. */
  scheduled: number;
}

/**
 * Props for {@link DeparturePicker}.
 *
 * `T` is the departure type, which can carry extra fields that `onSelect`
 * receives back.
 */
export interface DeparturePickerProps<
  T extends DepartureOption = DepartureOption,
> {
  /** The departures to list, in display order. */
  departures: readonly T[];
  /** The ID of the selected departure. No departure is marked when left out. */
  selectedId?: string;
  /** Called when the user picks a departure, with that departure. */
  onSelect: (departure: T) => void;
  /** The panel heading. Defaults to a clock icon and "Departures". */
  title?: React.ReactNode;
  /**
   * Content shown when there are no departures. Defaults to a "No departures
   * available." message.
   */
  emptyContent?: React.ReactNode;
  /** Content shown above the list, such as a loading message. */
  status?: React.ReactNode;
  /** Whether the departure buttons are disabled. Defaults to `false`. */
  disabled?: boolean;
}

/**
 * Shows a list of departures with their time until departure and delay, and
 * lets the user pick one.
 */
export function DeparturePicker<T extends DepartureOption>({
  departures,
  selectedId,
  onSelect,
  title,
  emptyContent,
  status,
  disabled = false,
}: DeparturePickerProps<T>) {
  const { t } = useTranslation("ui");
  const { formatTime } = useTimeDisplay();
  return (
    <Accordion
      open
      className="transit-stop-panel ow-departure-picker"
      title={
        title !== undefined ? (
          title
        ) : (
          <>
            <FontAwesome name="clock-o" aria-hidden="true" />{" "}
            {t("transit.departures.title")}
          </>
        )
      }
    >
      {status}
      {!departures.length ? (
        emptyContent !== undefined ? (
          emptyContent
        ) : (
          <p role="status">{t("transit.departures.empty")}</p>
        )
      ) : (
        <ListGroup>
          {departures.map((departure) => {
            const selected = departure.id === selectedId;
            return (
              <ListItem key={departure.id} as="li" style={{ padding: 0 }}>
                <button
                  type="button"
                  className="transit-departure-option"
                  aria-pressed={selected}
                  disabled={disabled}
                  onClick={() => onSelect(departure)}
                >
                  <span className="transit-departure-label">
                    <span
                      className="transit-departure-caret"
                      aria-hidden="true"
                    >
                      {selected && <FontAwesome name="caret-right" />}
                    </span>
                    <TimeDiffBadge
                      estimatedArrivalTime={departure.estimated}
                      scheduledArrivalTime={departure.scheduled}
                    />
                  </span>
                  <small>
                    {departure.estimated ? (
                      <Trans
                        t={t}
                        i18nKey="transit.departures.estimated"
                        values={{ time: formatTime(departure.estimated) }}
                        components={{ time: <span translate="no" /> }}
                      />
                    ) : (
                      <Trans
                        t={t}
                        i18nKey="transit.departures.scheduled"
                        values={{ time: formatTime(departure.scheduled) }}
                        components={{ time: <span translate="no" /> }}
                      />
                    )}
                  </small>
                </button>
              </ListItem>
            );
          })}
        </ListGroup>
      )}
    </Accordion>
  );
}
