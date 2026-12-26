import React from "react";
import { createPortal } from "react-dom";
import { Trans, useTranslation } from "react-i18next";
import {
  JourneyDirections,
  ItineraryDetails,
  TripOptionPicker,
} from "@overworld/ui/journeys";
import { endpointLabel } from "@overworld/journeys";
import { placeName } from "../nearby/util/placeDataLabels";
import { Button } from "@wintermuted/ui-react";
import type { TripPlannerProps } from "./TripPlannerModel";
import type { TripPlannerState } from "./useTripPlannerState";

/** Props for {@link TripPlannerResults}. */
type TripPlannerResultsProps = Pick<TripPlannerProps, "renderMapStatus"> & {
  /** The shared trip planner state from {@link useTripPlannerState}. */
  state: TripPlannerState;
};

/**
 * Shows the trip options and the details of the selected one, with the map
 * from `renderMapStatus` when given.
 */
export default function TripPlannerResults({
  state,
  renderMapStatus,
}: TripPlannerResultsProps) {
  const {
    itineraries,
    editingStops,
    plannedSearch,
    response,
    selectedItinerary,
    highlightedLeg,
    setMapLeg,
    catalog,
    previewTrip,
    clearTripPreview,
    activeItinerary,
    editingTrip,
    editTripButton,
    setEditingTrip,
    currentTripOption,
    setHoveredTrip,
    setFocusedTrip,
    setSelectedItinerary,
    transitColor,
    setHoveredLeg,
    setFocusedLeg,
  } = state;
  const { t } = useTranslation();
  return (
    <>
      {itineraries.length > 0 && (
        <section
          className="transit-planner-results"
          aria-label={t("planner.results.label")}
        >
          {editingStops && plannedSearch && (
            <p className="transit-planner-select-hint">
              <Trans
                i18nKey="planner.results.showingFor"
                components={{
                  from: <span translate="no" />,
                  to: <span translate="no" />,
                }}
                values={{
                  from: endpointLabel(
                    plannedSearch.from,
                    response?.from,
                    (place) => placeName(t, place),
                  ),
                  to: endpointLabel(plannedSearch.to, response?.to, (place) =>
                    placeName(t, place),
                  ),
                }}
              />
            </p>
          )}
          {renderMapStatus?.(
            itineraries,
            selectedItinerary,
            highlightedLeg,
            setMapLeg,
            catalog?.plannerRouteColors,
            previewTrip,
          )}
          <TripOptionPicker
            itineraries={itineraries}
            selectedIndex={selectedItinerary}
            editing={editingTrip}
            onEdit={() => setEditingTrip(true)}
            editButtonRef={editTripButton}
            currentOptionRef={currentTripOption}
            onCollapse={clearTripPreview}
            onHover={setHoveredTrip}
            onFocus={setFocusedTrip}
            transitColor={transitColor}
            onSelect={(index) => {
              clearTripPreview();
              setSelectedItinerary(index);
              setEditingTrip(false);
            }}
            onCancel={() => {
              clearTripPreview();
              setEditingTrip(false);
            }}
          />
          {activeItinerary && (
            <ItineraryDetails
              itinerary={activeItinerary}
              index={selectedItinerary}
              transitColor={transitColor}
              highlight={
                renderMapStatus
                  ? {
                      leg: highlightedLeg,
                      onHover: setHoveredLeg,
                      onFocus: setFocusedLeg,
                    }
                  : undefined
              }
            />
          )}
        </section>
      )}
    </>
  );
}

/** Props for {@link TripPlannerJourney}. */
type TripPlannerJourneyProps = Pick<TripPlannerProps, "directionsFooter"> & {
  /** The shared trip planner state from {@link useTripPlannerState}. */
  state: TripPlannerState;
};

/**
 * Shows step-by-step directions for the opened trip, and puts a button in
 * `directionsFooter` that opens directions for the selected trip or goes
 * back to planning.
 */
export function TripPlannerJourney({
  state,
  directionsFooter,
}: TripPlannerJourneyProps) {
  const {
    inJourney,
    journeyItinerary,
    journeyHeading,
    transitColor,
    activeItinerary,
    setJourneyItinerary,
    openJourney,
  } = state;
  const { t } = useTranslation();
  return (
    <>
      {inJourney && journeyItinerary && (
        <section
          className="transit-planner transit-planner--sidebar"
          aria-label={t("planner.results.journey")}
        >
          <JourneyDirections
            itinerary={journeyItinerary}
            headingRef={journeyHeading}
            transitColor={transitColor}
          />
        </section>
      )}
      {directionsFooter &&
        activeItinerary &&
        createPortal(
          <Button
            type="button"
            onClick={
              inJourney ? () => setJourneyItinerary(undefined) : openJourney
            }
          >
            {inJourney
              ? t("planner.results.backToPlanning")
              : t("planner.results.getDirections")}
          </Button>,
          directionsFooter,
        )}
    </>
  );
}
