import { Button } from "@wintermuted/ui-react";
import { placeCategoryForId, placeDetailLink } from "@overworld/places/catalog";
import { placesViewSearch, readPlacesView } from "@overworld/places/discovery";
import { matchPath } from "react-router-dom";

/** Which nearby view a URL shows. */
export interface NearbyRoute {
  /** The query string of the URL. */
  searchParams: URLSearchParams;
  /** Whether the URL is the nearby launcher. */
  isLanding: boolean;
  /** Whether the URL is the explore (nearby routes) view. */
  isExplore: boolean;
  /** Whether the URL is the trip planner. */
  isPlanner: boolean;
  /** Whether the URL is the places list or a place's details. */
  isPlaces: boolean;
  /** Whether the URL is the stop picker for directions. */
  isChoosingDirectionStop: boolean;
  /** Whether the URL is a directions view. */
  isDirections: boolean;
  /** Whether the URL shows one valid route's details on the map. */
  isRouteInfo: boolean;
  /** Whether the URL is a stop's page. */
  isStopDetail: boolean;
  /** Whether the stop page was opened from the home page. */
  fromHome: boolean;
}

/**
 * Reads which nearby view a URL shows.
 *
 * @param pathname - The URL path.
 * @param search - The URL query string, with or without the leading `?`.
 * @param isPlaceDetail - Whether the path matched a place's details page.
 */
export function readNearbyRoute(
  pathname: string,
  search: string,
  isPlaceDetail: boolean,
): NearbyRoute {
  const isExplore = Boolean(matchPath("/nearby/simple-routes", pathname));
  const searchParams = new URLSearchParams(search);
  const routeInfoValues = searchParams.getAll("route");
  const routeInfoId = routeInfoValues[0];
  const routeDetail = matchPath("/nearby/simple-routes/:id", pathname);
  const isStopDetail = Boolean(matchPath("/nearby/stops/:id", pathname));
  return {
    searchParams,
    isLanding: Boolean(matchPath("/nearby", pathname)),
    isExplore,
    isPlanner: Boolean(matchPath("/nearby/planner", pathname)),
    isPlaces: isPlaceDetail || Boolean(matchPath("/nearby/places", pathname)),
    isChoosingDirectionStop: Boolean(matchPath("/nearby/directions", pathname)),
    isDirections: Boolean(matchPath("/nearby/directions/*", pathname)),
    isRouteInfo:
      routeInfoValues.length === 1 &&
      /^\d+$/.test(routeInfoId) &&
      Number.isSafeInteger(Number(routeInfoId)) &&
      Number(routeInfoId) > 0 &&
      (isExplore ||
        (routeDetail?.params.id === routeInfoId &&
          /^[01]$/.test(searchParams.get("direction") ?? ""))),
    isStopDetail,
    fromHome:
      isStopDetail &&
      searchParams.getAll("referrer").length === 1 &&
      searchParams.get("referrer") === "/",
  };
}

/**
 * Returns where the nearby section's back link goes: the places list from a
 * place's details, the confirmed place from the planner, or the launcher.
 *
 * @param searchParams - The query string of the current URL.
 * @param isPlanner - Whether the trip planner is shown.
 * @param selectedPlaceId - The id of the place whose details are shown, if any.
 * @param retainedViewSearch - The places view query string to keep when going
 *   back to the places list.
 */
export function nearbySectionBackTo(
  searchParams: URLSearchParams,
  isPlanner: boolean,
  selectedPlaceId: string | undefined,
  retainedViewSearch: string,
) {
  if (selectedPlaceId) return `/nearby/places${retainedViewSearch}`;
  const plannerPlaceId = searchParams.get("toPlaceId");
  const plannerSharedView = readPlacesView(
    searchParams.get("placesView") || "",
  );
  const plannerViewSearch = plannerSharedView.view
    ? placesViewSearch(plannerSharedView.view, plannerSharedView.viewport)
    : "";
  return isPlanner &&
    (searchParams.get("confirmPlace") === "1" || plannerSharedView.view) &&
    placeCategoryForId(plannerPlaceId || "")
    ? placeDetailLink(plannerPlaceId, plannerViewSearch)
    : "/nearby";
}

/** The props for {@link NearbySidebarAlert}. */
export interface NearbySidebarAlertProps {
  /** The translated problem to show. */
  message: string;
  /** The translated label of the button that retries. */
  actionLabel: string;
  /** Called when the retry button is pressed. */
  onAction: () => void;
}

/** Shows a problem in the nearby sidebar with a button to try again. */
export function NearbySidebarAlert({
  message,
  actionLabel,
  onAction,
}: NearbySidebarAlertProps) {
  return (
    <div role="alert" className="transit-route-list-message">
      <p>{message}</p>
      <Button type="button" size="sm" onClick={onAction}>
        {actionLabel}
      </Button>
    </div>
  );
}

/** The props for {@link NearbySidebarSkeleton}. */
export interface NearbySidebarSkeletonProps {
  /** The translated loading message to show. */
  message: string;
}

/** Shows a loading message above placeholder rows while nearby results load. */
export function NearbySidebarSkeleton({ message }: NearbySidebarSkeletonProps) {
  return (
    <div className="transit-nearby-results-skeleton" role="status">
      <p>{message}</p>
      <div className="transit-nearby-skeleton-rows" aria-hidden="true">
        {[0, 1, 2, 3].map((row) => (
          <div className="transit-nearby-skeleton-row" key={row}>
            <span />
            <span />
            <span />
          </div>
        ))}
      </div>
    </div>
  );
}
