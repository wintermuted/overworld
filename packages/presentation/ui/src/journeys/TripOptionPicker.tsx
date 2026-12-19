import type { TripPlannerItinerary } from "@overworld/trimet-client";
import { Button } from "@wintermuted/ui-react";
import React from "react";
import {
  PlannerDisclosure,
  TripOptionSummary,
  transferCount,
  type TransitLegColor,
} from "./ItineraryPresentation";
import "./TripOptionPicker.scss";

/** Props for {@link TripOptionPicker}. */
export interface TripOptionPickerProps {
  /** The trip options to choose from. */
  itineraries: readonly TripPlannerItinerary[];
  /** The 0-based index of the chosen option in `itineraries`. */
  selectedIndex: number;
  /** Called when the user picks an option, with its index. */
  onSelect: (index: number) => void;
  /**
   * Whether the user is changing their choice, which shows the option list
   * instead of the chosen trip's summary. Defaults to `false`.
   */
  editing?: boolean;
  /**
   * Called when the user clicks "Edit trip". Without it, no edit button is
   * shown.
   */
  onEdit?: () => void;
  /**
   * Called when the user cancels editing. Without it, no cancel button is
   * shown.
   */
  onCancel?: () => void;
  /** Called when the user collapses the section. */
  onCollapse?: () => void;
  /**
   * Called when the pointer enters an option, with its index, and with
   * `undefined` when it leaves. Touch input is ignored.
   */
  onHover?: (index?: number) => void;
  /**
   * Called when an option gains focus, with its index, and with `undefined`
   * when it loses focus.
   */
  onFocus?: (index?: number) => void;
  /** A ref to the button for the chosen option in the list. */
  currentOptionRef?: React.Ref<HTMLButtonElement>;
  /** A ref to the "Edit trip" button. */
  editButtonRef?: React.Ref<HTMLButtonElement>;
  /**
   * The color for each transit leg's icon. Without it, icons use the text
   * color.
   */
  transitColor?: TransitLegColor;
  /**
   * Content shown when there are no options. Defaults to a "No trips
   * available." message.
   */
  emptyContent?: React.ReactNode;
}

/**
 * Lets the user choose one of several planned trips, then shows a summary of
 * the chosen trip with a button to change it.
 */
export function TripOptionPicker({
  itineraries,
  selectedIndex,
  onSelect,
  editing = false,
  onEdit,
  onCancel,
  onCollapse,
  onHover,
  onFocus,
  currentOptionRef,
  editButtonRef,
  transitColor,
  emptyContent = <p role="status">No trips available.</p>,
}: TripOptionPickerProps) {
  const active = itineraries[selectedIndex];
  return (
    <PlannerDisclosure
      title="Choose a trip"
      onCollapse={onCollapse}
      edit={
        active && !editing && onEdit
          ? {
              label: "Edit trip",
              buttonRef: editButtonRef ?? null,
              onClick: onEdit,
            }
          : undefined
      }
    >
      {!active || editing ? (
        <>
          {!itineraries.length ? (
            emptyContent
          ) : (
            <ul
              className="transit-planner-options"
              aria-label="Available trips"
            >
              {itineraries.map((itinerary, index) => (
                <li key={itinerary.id || index}>
                  <button
                    type="button"
                    className="transit-planner-option"
                    aria-current={selectedIndex === index ? "true" : undefined}
                    ref={selectedIndex === index ? currentOptionRef : undefined}
                    onPointerEnter={(event) => {
                      if (event.pointerType !== "touch") onHover?.(index);
                    }}
                    onPointerLeave={() => onHover?.(undefined)}
                    onFocus={() => onFocus?.(index)}
                    onBlur={() => onFocus?.(undefined)}
                    onClick={() => onSelect(index)}
                  >
                    <TripOptionSummary
                      itinerary={itinerary}
                      index={index}
                      current={selectedIndex === index}
                      transitColor={transitColor}
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {editing && onCancel && (
            <Button type="button" variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </>
      ) : (
        <div className="transit-planner-summary">
          <h4>
            Option {selectedIndex + 1}
            {active.startTime &&
              active.endTime &&
              ` · ${active.startTime}–${active.endTime}`}
          </h4>
          <p>
            {active.duration !== undefined && `${active.duration} min · `}
            {transferCount(active)}{" "}
            {transferCount(active) === 1 ? "transfer" : "transfers"}
            {active.distance !== undefined &&
              ` · ${active.distance.toFixed(2)} mi`}
            {active.fare !== undefined &&
              ` · $${active.fare.toFixed(2)} regular fare`}
          </p>
        </div>
      )}
    </PlannerDisclosure>
  );
}
