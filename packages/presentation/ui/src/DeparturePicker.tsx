import { Accordion, ListGroup, ListItem } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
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
  title = (
    <>
      <FontAwesome name="clock-o" aria-hidden="true" /> Departures
    </>
  ),
  emptyContent = <p role="status">No departures available.</p>,
  status,
  disabled = false,
}: DeparturePickerProps<T>) {
  const { formatTime } = useTimeDisplay();
  return (
    <Accordion
      open
      className="transit-stop-panel ow-departure-picker"
      title={title}
    >
      {status}
      {!departures.length ? (
        emptyContent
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
                    {departure.estimated ? "Estimated" : "Scheduled"}:{" "}
                    {formatTime(departure.estimated || departure.scheduled)}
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
