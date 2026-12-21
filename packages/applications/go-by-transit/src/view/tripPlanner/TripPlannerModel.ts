import type React from "react";
import type { EndpointField, PlannerEndpoint } from "@overworld/journeys";
import type { InterestPlace } from "@overworld/places/catalog";
import type { PlannerRouteColors } from "../../api/trimet/plannerRouteColors";
import type { StopCatalogStop } from "../../api/trimet/stopCatalog";
import type {
  TripPlannerItinerary,
  TripPlannerResponse,
} from "../../api/trimet/tripplanner";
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
  | { status: "error"; message: PlannerMessage }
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

/**
 * A trip search or validation problem to show the user, shown by
 * `PlannerMessageText`:
 *
 * - `placeUnverified`: a linked place doesn't match its location snapshot.
 * - `linkedLocationInvalid`: a linked location can't be parsed.
 * - `sameStops` / `sameLocations`: both ends of the trip are the same.
 * - `uncertainLocation`: TriMet couldn't identify a location; `detail` is
 *   TriMet's message.
 * - `apiError`: TriMet's own error message, in `detail`.
 * - `noTrip`: TriMet found no trip and gave no reason.
 * - `loadFailed`: the trip request failed.
 * - `noNearbyStop`: no stop is within a mile of the user's location.
 * - `locationFailed`: the user's location couldn't be read.
 * - `checkCoordinates`: the coordinates typed for `field` are invalid.
 * - `chooseEndpoints`: an origin or destination is missing.
 */
export type PlannerMessage =
  | {
      kind:
        | "placeUnverified"
        | "linkedLocationInvalid"
        | "sameStops"
        | "sameLocations"
        | "noTrip"
        | "loadFailed"
        | "noNearbyStop"
        | "locationFailed"
        | "chooseEndpoints";
    }
  | { kind: "uncertainLocation" | "apiError"; detail: string }
  | { kind: "checkCoordinates"; field: EndpointField };

/** Returns the message to show when both ends of a trip are the same. */
export function sameEndpointMessage(
  from: PlannerEndpoint,
  to: PlannerEndpoint,
): PlannerMessage {
  return {
    kind:
      from.kind === "stop" && to.kind === "stop"
        ? "sameStops"
        : "sameLocations",
  };
}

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
    previewTrip?: number,
  ) => React.ReactNode;
}
