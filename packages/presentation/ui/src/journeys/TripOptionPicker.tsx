import type { TripPlannerItinerary } from "@overworld/trimet-client";
import { METERS_PER_MILE, useFormatters } from "@overworld/i18n";
import { Button } from "@wintermuted/ui-react";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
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
  emptyContent,
}: TripOptionPickerProps) {
  const { t } = useTranslation("ui");
  const { formatDistance, formatNumber } = useFormatters();
  const time = <span translate="no" />;
  const active = itineraries[selectedIndex];
  return (
    <PlannerDisclosure
      title={t("journeys.chooseTrip")}
      onCollapse={onCollapse}
      edit={
        active && !editing && onEdit
          ? {
              label: t("journeys.editTrip"),
              buttonRef: editButtonRef ?? null,
              onClick: onEdit,
            }
          : undefined
      }
    >
      {!active || editing ? (
        <>
          {!itineraries.length ? (
            (emptyContent ?? <p role="status">{t("journeys.noTrips")}</p>)
          ) : (
            <ul
              className="transit-planner-options"
              aria-label={t("journeys.availableTrips")}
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
              {t("journeys.cancel")}
            </Button>
          )}
        </>
      ) : (
        <div className="transit-planner-summary">
          <h4>
            {t("journeys.option", { number: selectedIndex + 1 })}
            {active.startTime && active.endTime && (
              <>
                {" · "}
                <Trans
                  t={t}
                  i18nKey="journeys.timeRange"
                  values={{ start: active.startTime, end: active.endTime }}
                  components={{ start: time, end: time }}
                />
              </>
            )}
          </h4>
          <p>
            {[
              active.duration !== undefined &&
                t("time.minutes", { count: active.duration }),
              t("journeys.transfers", { count: transferCount(active) }),
              active.distance !== undefined && (
                <span key="distance" translate="no">
                  {formatDistance(active.distance * METERS_PER_MILE)}
                </span>
              ),
              active.fare !== undefined && (
                <Trans
                  key="fare"
                  t={t}
                  i18nKey="journeys.regularFare"
                  values={{
                    fare: formatNumber(active.fare, {
                      style: "currency",
                      currency: "USD",
                    }),
                  }}
                  components={{ fare: <span translate="no" /> }}
                />
              ),
            ]
              .filter(Boolean)
              .map((part, index) => (
                <React.Fragment key={index}>
                  {index > 0 && " · "}
                  {part}
                </React.Fragment>
              ))}
          </p>
        </div>
      )}
    </PlannerDisclosure>
  );
}
