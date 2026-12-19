import type React from "react";
import type { PlannerEndpoint } from "@overworld/journeys";
import type { InterestPlace } from "@overworld/places/catalog";
import type { PlannerRouteColors } from "../../api/trimet/plannerRouteColors";
import type { StopCatalogStop } from "../../api/trimet/stopCatalog";
import type { TripPlannerItinerary, TripPlannerResponse } from "../../api/trimet/tripplanner";
import type { SavedPlannerStop } from "./PlannerStopSelect";

/**
 * A shared empty stop list, used while the stop catalog is not loaded so
 * that dependent hooks see a stable reference.
 */
export const EMPTY_STOPS: StopCatalogStop[] = [];

/**
 * The status of the current trip search.
 *
 * - `idle`: no search is running, usually because an endpoint is missing.
 * - `loading`: a search is in progress.
 * - `error`: the search failed or the endpoints are invalid; `message`
 *   explains why.
 * - `ready`: trip options were found.
 * - `empty`: the search succeeded but found no trips.
 */
export type TripState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready" | "empty" };

/** The last successful trip search, with its endpoints and TriMet's response. */
export type PlannedSearch = {
  /** The origin that was searched. */
  from: PlannerEndpoint;
  /** The destination that was searched. */
  to: PlannerEndpoint;
  /** The trip planner response, with at least one itinerary. */
  response: TripPlannerResponse;
};

/** The hint shown when the user enters coordinates that can't be parsed. */
export const coordinateHelp = "Enter longitude, latitude (for example -122.68, 45.52).";

/** Props for {@link TripPlannerView}. */
export interface TripPlannerProps {
  /**
   * Whether the planner is shown in the nearby sidebar. The sidebar layout
   * shows endpoint markers and recent trips and hides the partial-results
   * notice. Defaults to `false`.
   */
  inSidebar?: boolean;
  /**
   * The element that the "Get directions" and "Back to planning" button is
   * rendered into. When left out, that button is not shown.
   */
  directionsFooter?: HTMLDivElement;
  /**
   * Saved stop shortcuts offered in the stop pickers. When left out, no
   * shortcuts are offered.
   */
  savedStops?: SavedPlannerStop[];
  /**
   * A function that renders content above the planner for the destination
   * place, called with `undefined` when the destination is not a named
   * place. When left out, nothing is rendered.
   */
  renderPlaceDestination?: (place?: InterestPlace) => React.ReactNode;
  /**
   * A function that renders the map for the trip options, given the
   * itineraries, the selected itinerary index (`-1` for none), the
   * highlighted leg index, a callback that highlights a leg from the map,
   * the route colors and the index of the trip being previewed. When left
   * out, no map is shown and itinerary legs can't be highlighted.
   */
  renderMapStatus?: (
    itineraries: TripPlannerItinerary[],
    selected: number,
    highlightedLeg: number | undefined,
    onMapLeg: (leg?: number) => void,
    routeColors?: PlannerRouteColors,
    previewTrip?: number
  ) => React.ReactNode;
}

