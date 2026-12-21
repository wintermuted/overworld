import React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@wintermuted/ui-react";
import { PLACE_CATEGORIES } from "@overworld/places/catalog";
import { placeCategoryName } from "../nearby/util/placeLabels";
import { SHORTCUTS } from "../../api/localstorage/bookmarkShortcuts";
import { useBookmarkShortcuts } from "@overworld/bookmarks/react";
import { useBookmarks } from "../../state/bookmarks/BookmarksProvider";
import type { TripPlannerProps } from "./TripPlannerModel";
import useTripPlannerState from "./useTripPlannerState";
import TripPlannerForm from "./TripPlannerForm";
import PlannerMessageText from "./PlannerMessageText";
import TripPlannerResults, { TripPlannerJourney } from "./TripPlannerResults";
import "./TripPlannerView.scss";

/**
 * Shows the {@link TripPlannerView} with the user's bookmarked stop
 * shortcuts offered in the stop pickers.
 */
export function ConnectedTripPlannerView(props: TripPlannerProps) {
  const { t } = useTranslation();
  const { stops: bookmarks } = useBookmarks();
  const { shortcuts, errorCode } = useBookmarkShortcuts(bookmarks);
  const savedStops = SHORTCUTS.flatMap(({ key, kind }) => {
    const id = shortcuts[key];
    if (kind !== "stop" || id === undefined || !bookmarks[id]) return [];
    return [
      {
        id,
        label:
          key === "home_location"
            ? t("planner.savedStops.home")
            : t("planner.savedStops.work"),
      },
    ];
  });
  return (
    <>
      {errorCode && <p role="alert">{t("planner.shortcutsUnavailable")}</p>}
      <TripPlannerView {...props} savedStops={savedStops} />
    </>
  );
}

/**
 * Lets the user plan a TriMet trip between stops, addresses, places or
 * coordinates, compare trip options and follow directions.
 */
export default function TripPlannerView({
  inSidebar = false,
  directionsFooter,
  renderMapStatus,
  renderPlaceDestination,
  savedStops,
}: TripPlannerProps) {
  const { t } = useTranslation();
  const state = useTripPlannerState({ inSidebar, directionsFooter });
  const {
    toInterestPlace,
    inJourney,
    planningContent,
    fromPlaceId,
    toPlaceId,
    placeCatalog,
    tripState,
    fromLinkedLocation,
    fromParam,
    toLinkedLocation,
    toParam,
    setTripRetry,
    response,
    historyUnavailable,
  } = state;

  return (
    <>
      {renderPlaceDestination?.(toInterestPlace)}
      <section
        className={`transit-planner${inSidebar ? " transit-planner--sidebar" : ""}`}
        aria-labelledby="transit-planner-title"
        hidden={inJourney}
        ref={planningContent}
      >
        <TripPlannerForm
          state={state}
          inSidebar={inSidebar}
          savedStops={savedStops}
        />
        {(fromPlaceId || toPlaceId) &&
          PLACE_CATEGORIES.map(
            (category) =>
              placeCatalog.sources[category].error && (
                <p role="alert" key={category}>
                  {t("planner.placesFailed", {
                    category: placeCategoryName(t, category),
                  })}{" "}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => placeCatalog.retry(category)}
                  >
                    {t("planner.retryPlaces")}
                  </Button>
                </p>
              ),
          )}

        {tripState.status === "loading" && (
          <p className="transit-planner-message" role="status">
            {t("planner.finding")}
          </p>
        )}
        {tripState.status === "error" && (
          <div className="transit-planner-message" role="alert">
            <p>
              <PlannerMessageText message={tripState.message} />
            </p>
            {(fromLinkedLocation ?? fromParam) &&
              (toLinkedLocation ?? toParam) && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setTripRetry((value) => value + 1)}
                >
                  {t("planner.retryTrip")}
                </Button>
              )}
          </div>
        )}
        {tripState.status === "idle" &&
          !fromParam &&
          !toParam &&
          fromLinkedLocation === null &&
          toLinkedLocation === null && (
            <p className="transit-planner-message" role="status">
              {t("planner.chooseBoth")}
            </p>
          )}
        {tripState.status === "idle" &&
          Boolean(
            fromParam || toParam || fromLinkedLocation || toLinkedLocation,
          ) && (
            <p className="transit-planner-message" role="status">
              {t("planner.completeBoth")}
            </p>
          )}

        {response?.partial && !inSidebar && (
          <p className="transit-planner-partial" role="status">
            {t("planner.partial")}
          </p>
        )}
        {historyUnavailable && (
          <p role="status">{t("planner.historyUnavailable")}</p>
        )}
        {tripState.status === "empty" && (
          <p className="transit-planner-message" role="status">
            {t("planner.empty")}
          </p>
        )}
        <TripPlannerResults state={state} renderMapStatus={renderMapStatus} />
      </section>
      <TripPlannerJourney state={state} directionsFooter={directionsFooter} />
    </>
  );
}
