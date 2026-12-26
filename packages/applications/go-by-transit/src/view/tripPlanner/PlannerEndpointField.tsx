import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { Button, FieldGroup, Input } from "@wintermuted/ui-react";
import FontAwesome from "react-fontawesome";
import { resolveStopReference, type EndpointField } from "@overworld/journeys";
import PlannerStopSelect, { type SavedPlannerStop } from "./PlannerStopSelect";
import { EMPTY_STOPS } from "./TripPlannerModel";
import { placeName } from "../nearby/util/placeDataLabels";
import type { TripPlannerState } from "./useTripPlannerState";

/** Props for {@link PlannerEndpointField}. */
interface PlannerEndpointFieldProps {
  /** Which endpoint the field edits: the origin or the destination. */
  field: EndpointField;
  /** The shared trip planner state from {@link useTripPlannerState}. */
  state: TripPlannerState;
  /**
   * Saved stop shortcuts offered in the stop picker. When left out, no
   * shortcuts are offered.
   */
  savedStops?: SavedPlannerStop[];
}

/**
 * Lets the user choose a trip origin or destination, either as a TriMet stop
 * or as an address, place or coordinates, or as the stop nearest their
 * location.
 */
export default function PlannerEndpointField({
  field,
  state,
  savedStops,
}: PlannerEndpointFieldProps) {
  const {
    fromStop,
    toStop,
    fromLocation,
    toLocation,
    setFromLocation,
    setToLocation,
    fromInterestPlace,
    toInterestPlace,
    setFromInterestPlace,
    setToInterestPlace,
    fromParam,
    toParam,
    catalog,
    catalogState,
    locating,
    cancelLocationLookup,
    setValidationError,
    chooseStop,
    useNearestStop,
    pendingEndpointFocus,
  } = state;
  const { t } = useTranslation();
  const isFrom = field === "from";
  const selected = isFrom ? fromStop : toStop;
  const label = isFrom
    ? t("planner.form.boardingStop")
    : t("planner.form.destinationStop");
  const id = isFrom ? "planner-from" : "planner-to";
  const location = isFrom ? fromLocation : toLocation;
  const setLocation = isFrom ? setFromLocation : setToLocation;
  const interestPlace = isFrom ? fromInterestPlace : toInterestPlace;
  const setInterestPlace = isFrom ? setFromInterestPlace : setToInterestPlace;
  const reference = isFrom ? fromParam : toParam;
  const referenceResolution =
    catalog && reference
      ? resolveStopReference(catalog.stops, reference)
      : undefined;
  const nearestStopLabel = isFrom
    ? t("planner.endpoint.nearestBoarding")
    : t("planner.endpoint.nearestDestination");

  return (
    <div className="transit-planner-stop-field">
      <div className="transit-planner-endpoint-row">
        {location !== undefined ? (
          <FieldGroup
            label={
              isFrom
                ? t("planner.endpoint.originLocation")
                : t("planner.endpoint.destinationLocation")
            }
            htmlFor={id}
          >
            <Input
              id={id}
              value={location}
              maxLength={240}
              autoComplete="off"
              aria-describedby={`${id}-hint`}
              onChange={(event) => {
                cancelLocationLookup();
                setLocation(event.target.value);
                setInterestPlace(undefined);
                setValidationError(undefined);
              }}
            />
          </FieldGroup>
        ) : (
          <FieldGroup label={label} htmlFor={id}>
            <PlannerStopSelect
              id={id}
              stops={catalog?.stops ?? EMPTY_STOPS}
              savedStops={savedStops}
              selected={selected}
              loading={catalogState.loading}
              onChange={(stop) => {
                cancelLocationLookup();
                chooseStop(stop, field);
              }}
            />
          </FieldGroup>
        )}
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="transit-planner-nearest-stop"
          disabled={!catalog || Boolean(locating)}
          aria-label={nearestStopLabel}
          title={nearestStopLabel}
          aria-describedby="planner-location-privacy"
          onClick={() => void useNearestStop(field)}
        >
          <FontAwesome
            name={locating === field ? "spinner" : "location-arrow"}
            spin={locating === field}
            aria-hidden="true"
          />
        </Button>
      </div>
      {location !== undefined ? (
        <div className="transit-planner-location-field">
          {interestPlace && (
            <p>
              <strong translate={interestPlace.name ? "no" : undefined}>
                {placeName(t, interestPlace)}
              </strong>
              <br />
              {t("planner.endpoint.approximatePoint")}
            </p>
          )}
          <p className="transit-planner-select-hint" id={`${id}-hint`}>
            {t("planner.endpoint.locationHint")}
          </p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="transit-planner-mode-button"
            onClick={() => {
              cancelLocationLookup();
              pendingEndpointFocus.current = field;
              setLocation(undefined);
              setInterestPlace(undefined);
              setValidationError(undefined);
            }}
          >
            {isFrom
              ? t("planner.endpoint.useBoardingStop")
              : t("planner.endpoint.useDestinationStop")}
          </Button>
        </div>
      ) : (
        <>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="transit-planner-mode-button transit-planner-location-toggle"
            onClick={() => {
              cancelLocationLookup();
              pendingEndpointFocus.current = field;
              setLocation("");
              setValidationError(undefined);
            }}
          >
            {isFrom
              ? t("planner.endpoint.otherOrigin")
              : t("planner.endpoint.otherDestination")}
          </Button>
          {!selected &&
            referenceResolution &&
            referenceResolution.matches.length > 1 && (
              <p className="transit-planner-field-message" role="alert">
                {t("planner.endpoint.multipleMatches")}
              </p>
            )}
          {!selected &&
            referenceResolution &&
            referenceResolution.matches.length === 0 && (
              <p className="transit-planner-field-message" role="alert">
                <Trans
                  i18nKey="planner.endpoint.notFound"
                  components={{ reference: <span translate="no" /> }}
                  values={{ reference }}
                />
              </p>
            )}
        </>
      )}
    </div>
  );
}
