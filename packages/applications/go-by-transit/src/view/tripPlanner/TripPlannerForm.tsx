import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { PlannerDisclosure } from "@overworld/ui/journeys";
import { endpointLabel } from "@overworld/journeys";
import { placeName } from "../nearby/util/placeDataLabels";
import { Button, FieldGroup } from "@wintermuted/ui-react";
import { MultiSelect } from "@overworld/ui/select";
import FontAwesome from "react-fontawesome";
import type { RecentJourney } from "../../api/localstorage/recentJourneys";
import { EndpointMarker } from "./DirectionsStopPair";
import PlannerEndpointField from "./PlannerEndpointField";
import PlannerMessageText from "./PlannerMessageText";
import type { TripPlannerProps } from "./TripPlannerModel";
import type { TripPlannerState } from "./useTripPlannerState";

/** Props for {@link TripPlannerForm}. */
type TripPlannerFormProps = Pick<
  TripPlannerProps,
  "inSidebar" | "savedStops"
> & {
  /** The shared trip planner state from {@link useTripPlannerState}. */
  state: TripPlannerState;
};

/**
 * Shows the trip search form, or a summary of the searched endpoints with an
 * edit button once trips are found.
 */
export default function TripPlannerForm({
  state,
  inSidebar,
  savedStops,
}: TripPlannerFormProps) {
  const {
    stopSummary,
    editStopsButton,
    focusBoardingStop,
    setEditingStops,
    searchFields,
    tripState,
    confirmPlace,
    fromNamedPlace,
    toNamedPlace,
    searchParams,
    recentTrips,
    chooseRecentTrip,
    catalogState,
    catalog,
    submit,
    fromLocation,
    toLocation,
    fromStop,
    toStop,
    swapEndpoints,
    locating,
    validationError,
  } = state;
  const { t } = useTranslation();
  const fromOrigin = searchParams.get("fromOrigin");
  return (
    <PlannerDisclosure
      title={t("planner.form.title")}
      headingId="transit-planner-title"
      edit={
        stopSummary
          ? {
              label:
                stopSummary.from.kind === "stop" &&
                stopSummary.to.kind === "stop"
                  ? t("planner.form.editStops")
                  : t("planner.form.editLocations"),
              buttonRef: editStopsButton,
              onClick: () => {
                focusBoardingStop.current = true;
                setEditingStops(true);
              },
            }
          : undefined
      }
    >
      {stopSummary ? (
        <dl
          className={`transit-planner-stop-summary transit-planner-endpoint-pair${inSidebar ? " transit-planner-endpoint-pair--rail" : ""}`}
        >
          <div className="transit-planner-endpoint">
            <dt>
              {inSidebar && <EndpointMarker field="from" />}
              {stopSummary.from.kind === "stop"
                ? t("planner.form.boardingStop")
                : t("planner.form.origin")}
            </dt>
            <dd translate="no">
              {endpointLabel(
                stopSummary.from,
                stopSummary.response.from,
                (place) => placeName(t, place),
              )}
            </dd>
          </div>
          <div className="transit-planner-endpoint">
            <dt>
              {inSidebar && <EndpointMarker field="to" />}
              {stopSummary.to.kind === "stop"
                ? t("planner.form.destinationStop")
                : t("planner.form.destination")}
            </dt>
            <dd translate="no">
              {endpointLabel(stopSummary.to, stopSummary.response.to, (place) =>
                placeName(t, place),
              )}
            </dd>
          </div>
        </dl>
      ) : (
        <fieldset
          ref={searchFields}
          className="transit-planner-search-fields"
          disabled={tripState.status === "loading"}
          aria-label={t("planner.form.search")}
        >
          {!inSidebar && (
            <p className="transit-planner-intro">{t("planner.form.intro")}</p>
          )}
          {confirmPlace && (fromNamedPlace || toNamedPlace) && (
            <p role="status" className="transit-planner-message">
              {fromOrigin === "device"
                ? t("planner.form.confirmPlaceDevice")
                : fromOrigin === "area"
                  ? t("planner.form.confirmPlaceArea")
                  : fromOrigin === "pin"
                    ? t("planner.form.confirmPlacePin")
                    : t("planner.form.confirmPlace")}
            </p>
          )}

          {recentTrips?.unavailable ? (
            <p className="transit-planner-message" role="status">
              {t("planner.form.recentUnavailable")}
            </p>
          ) : (
            recentTrips?.journeys.length > 0 && (
              <div className="transit-planner-recent">
                <FieldGroup
                  label={t("planner.form.recentTrips")}
                  htmlFor="planner-recent"
                >
                  <MultiSelect<RecentJourney, false>
                    inputId="planner-recent"
                    isMulti={false}
                    options={recentTrips.journeys}
                    value={null}
                    onChange={chooseRecentTrip}
                    getOptionLabel={({ from, to }) =>
                      t("planner.form.recentTrip", {
                        from: from.desc,
                        fromId: from.locid,
                        to: to.desc,
                        toId: to.locid,
                      })
                    }
                    getOptionValue={({ from, to }) =>
                      `${from.locid}-${to.locid}`
                    }
                    formatOptionLabel={({ from, to }) => (
                      <Trans
                        i18nKey="planner.form.recentTripShown"
                        values={{
                          from: from.desc,
                          fromId: from.locid,
                          to: to.desc,
                          toId: to.locid,
                        }}
                        components={{
                          from: <bdi translate="no" />,
                          to: <bdi translate="no" />,
                        }}
                      />
                    )}
                    placeholder={t("planner.form.chooseRecent")}
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    menuPlacement="auto"
                    maxMenuHeight={240}
                    styles={{
                      control: (base) => ({
                        ...base,
                        minHeight: "var(--wm-control-height)",
                      }),
                      menu: (base) => ({ ...base, fontSize: "0.875rem" }),
                      menuPortal: (base) => ({ ...base, zIndex: 5 }),
                    }}
                  />
                </FieldGroup>
              </div>
            )
          )}

          {catalogState.loading && (
            <p role="status">
              {catalog
                ? t("planner.form.refreshingStops")
                : t("planner.form.loadingStops")}
            </p>
          )}
          {catalogState.error && (
            <div role="alert" className="transit-planner-message">
              <p>
                {catalog
                  ? t("planner.form.catalogFailedCached")
                  : t("planner.form.catalogFailed")}
              </p>
              <Button
                type="button"
                variant="secondary"
                onClick={catalogState.refresh}
              >
                {t("planner.form.retryStops")}
              </Button>
            </div>
          )}

          <form className="transit-planner-form" onSubmit={submit}>
            <div
              className={`transit-planner-endpoint-pair transit-planner-endpoint-pair--editing${inSidebar ? " transit-planner-endpoint-pair--rail" : ""}`}
            >
              <div className="transit-planner-endpoint">
                {inSidebar && <EndpointMarker field="from" />}
                <PlannerEndpointField
                  field="from"
                  state={state}
                  savedStops={savedStops}
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="transit-planner-swap"
                aria-label={t("planner.form.swap")}
                title={t("planner.form.swap")}
                disabled={
                  !(
                    fromLocation?.trim() ||
                    toLocation?.trim() ||
                    (fromLocation === undefined && fromStop) ||
                    (toLocation === undefined && toStop)
                  )
                }
                onClick={swapEndpoints}
              >
                <FontAwesome name="exchange" aria-hidden="true" />
              </Button>
              <div className="transit-planner-endpoint">
                {inSidebar && <EndpointMarker field="to" />}
                <PlannerEndpointField
                  field="to"
                  state={state}
                  savedStops={savedStops}
                />
              </div>
            </div>
            <p
              className="transit-planner-select-hint"
              id="planner-location-privacy"
            >
              {t("planner.form.privacy")}
            </p>
            {locating && (
              <p className="transit-planner-select-hint" role="status">
                {t("planner.form.findingNearest")}
              </p>
            )}
            {(fromLocation === undefined || toLocation === undefined) && (
              <p className="transit-planner-select-hint">
                {t("planner.form.searchHint")}
              </p>
            )}
            {validationError && (
              <p className="transit-planner-message" role="alert">
                <PlannerMessageText message={validationError} />
              </p>
            )}
            <Button
              type="submit"
              disabled={
                Boolean(locating) ||
                (fromLocation === undefined
                  ? !fromStop || catalogState.loading
                  : !fromLocation.trim()) ||
                (toLocation === undefined
                  ? !toStop || catalogState.loading
                  : !toLocation.trim())
              }
            >
              {t("planner.form.submit")}
            </Button>
          </form>
        </fieldset>
      )}
    </PlannerDisclosure>
  );
}
