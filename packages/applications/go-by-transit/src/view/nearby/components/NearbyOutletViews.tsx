import React from "react";
import { Dictionary, size } from "lodash";
import { Map } from "mapbox-gl";
import { Feature, LineString } from "geojson";
import { useOutletContext } from "react-router";
import { Link, useLocation } from "react-router-dom";
import FontAwesome from "react-fontawesome";
import { useTranslation } from "react-i18next";
import { StopData, TrimetRoute } from "../../../api/trimet/interfaces/types";
import { ArrivalLocation } from "../../../api/trimet/interfaces/arrivals";
import { TrimetRoute as DetailedRoute } from "../../../api/trimet/interfaces/routes";
import { DirectionsSelection } from "../util/mapbox/directionsSelection";
import { TripCorridor } from "@overworld/places/discovery";
import { ConnectedTripPlannerView } from "../../tripPlanner/TripPlannerView";
import NearbySimpleRoutes from "./NearbySimpleRoutes";
import NearbySimpleRouteArrivals from "./NearbySimpleRouteArrivals";
import { NearbyStopsDetail } from "./NearbyStopsDetail";
import NearbyStops from "./NearbyStops";
import NearbyRoutes from "./NearbyRoutes";
import NearbyDirections from "./NearbyDirections";
import NearbyPlannerPaths from "./NearbyPlannerPaths";
import NearbyPlaceDestination from "./NearbyPlaceDestination";

/**
 * The values the nearby view passes to its child routes through the router
 * outlet context: shared map state, nearby search results and handlers that
 * draw on the map.
 */
export interface NearbyViewComponentOutletContextProps {
  /** The nearby map for the planner, or `undefined` until it has loaded. */
  plannerMap?: Map;
  /** Whether the planner stops drawing on the map while following a vehicle. */
  plannerMapSuspended?: boolean;
  /**
   * The element to render the trip planner's directions footer into, or
   * `undefined` until it is mounted.
   */
  plannerFooter?: HTMLDivElement;
  /** The search location as `[longitude, latitude]`. */
  currentLocation: number[];
  /** The routes that serve the nearby stops, grouped by route. */
  nearbyRoutes: Dictionary<TrimetRoute[]>;
  /** The stops within the search radius. */
  nearbyStops: StopData;
  /** The selected search radius, in feet. */
  radiusSize: number;
  /** Called when the user picks a different search radius. */
  handleRadiusSelectionChange: (e: any) => void;
  /** Creates the nearby map. */
  initializeMap: () => void;
  /**
   * Called when a stop's details open, with its location. Marks the stop on the
   * map and returns a function that removes the marker, or nothing if the map
   * hasn't loaded.
   */
  handleStopOpened: (stopLocation: ArrivalLocation) => void | (() => void);
  /**
   * Called when the directions selection changes. Draws it on the map, calls
   * `onError` if that fails, and returns a function that removes the drawing.
   */
  handleDirectionsSelection: (
    selection: DirectionsSelection,
    onError: () => void,
  ) => () => void;
  /**
   * Called when a directions stop is hovered or focused, with its id, or with
   * no id to clear the highlight.
   */
  handleDirectionsStopHighlighted: (stopId?: number) => void;
  /**
   * Called when a nearby stop is hovered or focused, with its id, or with no
   * id to clear the highlight.
   */
  handleNearbyStopHighlighted: (stopId?: number) => void;
  /**
   * Called when the simple routes view opens; redraws the nearby stops on the
   * map.
   */
  handleSimpleRoutesOpened: () => void;
  /** Whether walking routes to stops are shown. */
  walkingEnabled: boolean;
  /**
   * Called when a walking route changes. Draws it on the map and returns a
   * function that removes it.
   */
  handleWalkingRouteChanged: (feature: Feature<LineString>) => () => void;
  /**
   * Called when a route's details open. Draws the route on the map, calls
   * `onError` if that fails, and returns a function that removes it.
   */
  handleRouteInfoChanged: (
    route: DetailedRoute,
    onError: () => void,
  ) => () => void;
  /**
   * Called when a stop in a route's details is hovered or focused, with its
   * id, or with no id to clear the highlight.
   */
  handleRouteInfoStopHighlighted: (stopId?: number) => void;
  /**
   * Called when the user asks to find places along a planned trip. When left
   * out, the planner doesn't offer it.
   */
  discoverPlacesAlongTrip?: (trip: TripCorridor) => void;
}

/** Shows the trip planner in the sidebar, drawing trips on the nearby map. */
export function NearbyTripPlannerComponent() {
  const {
    plannerMap,
    plannerMapSuspended,
    plannerFooter,
    walkingEnabled,
    discoverPlacesAlongTrip,
  } = useOutletContext<NearbyViewComponentOutletContextProps>();
  const location = useLocation();
  return (
    <ConnectedTripPlannerView
      inSidebar
      directionsFooter={plannerFooter}
      renderPlaceDestination={(place) => (
        <NearbyPlaceDestination map={plannerMap} place={place} />
      )}
      renderMapStatus={(
        itineraries,
        selected,
        highlightedLeg,
        onMapLeg,
        routeColors,
        previewTrip,
      ) => (
        <NearbyPlannerPaths
          map={plannerMap}
          suspended={plannerMapSuspended}
          itineraries={itineraries}
          selected={selected}
          previewTrip={previewTrip}
          walkingEnabled={walkingEnabled}
          highlightedLeg={highlightedLeg}
          onMapLeg={onMapLeg}
          routeColors={routeColors}
          onDiscoverPlaces={
            discoverPlacesAlongTrip
              ? (trip) =>
                  discoverPlacesAlongTrip({
                    ...trip,
                    returnTo: `${location.pathname}${location.search}`,
                  })
              : undefined
          }
        />
      )}
    />
  );
}

/** Shows the details and arrivals of the stop in the URL. */
export function NearbyStopDetailComponent() {
  const {
    currentLocation,
    handleStopOpened,
    walkingEnabled,
    handleWalkingRouteChanged,
  } = useOutletContext<NearbyViewComponentOutletContextProps>();
  return (
    <NearbyStopsDetail
      currentLocation={currentLocation}
      handleStopOpened={handleStopOpened}
      walkingEnabled={walkingEnabled}
      onWalkingRouteChanged={handleWalkingRouteChanged}
    />
  );
}

/** Shows the list of stops near the search location. */
export function NearbyStopsComponent() {
  const {
    currentLocation,
    nearbyRoutes,
    nearbyStops,
    radiusSize,
    handleRadiusSelectionChange,
    handleNearbyStopHighlighted,
    walkingEnabled,
  } = useOutletContext<NearbyViewComponentOutletContextProps>();

  const stopCount = nearbyStops?.location?.length;
  const routeCount = size(nearbyRoutes);

  return (
    <div>
      <br />
      <NearbyStops
        currentLocation={currentLocation}
        radiusSize={radiusSize}
        nearbyStops={nearbyStops}
        stopCount={stopCount}
        routeCount={routeCount}
        handleRadiusSelectionChange={handleRadiusSelectionChange}
        onStopHighlightChanged={handleNearbyStopHighlighted}
        walkingEnabled={walkingEnabled}
      />
    </div>
  );
}

/** Shows the routes near the search location in the simple routes view. */
export function NearbySimpleRoutesComp() {
  const {
    nearbyRoutes,
    nearbyStops,
    currentLocation,
    radiusSize,
    handleRadiusSelectionChange,
    handleSimpleRoutesOpened,
    handleNearbyStopHighlighted,
    handleRouteInfoChanged,
    handleRouteInfoStopHighlighted,
    walkingEnabled,
  } = useOutletContext<NearbyViewComponentOutletContextProps>();

  const stopCount = nearbyStops?.location?.length;
  const routeCount = size(nearbyRoutes);

  return (
    <div>
      <NearbySimpleRoutes
        nearbyStops={nearbyStops}
        currentLocation={currentLocation}
        radiusSize={radiusSize}
        handleRadiusSelectionChange={handleRadiusSelectionChange}
        handleSimpleRoutesOpened={handleSimpleRoutesOpened}
        onStopHighlightChanged={handleNearbyStopHighlighted}
        onRouteInfoChanged={handleRouteInfoChanged}
        onRouteInfoStopHighlighted={handleRouteInfoStopHighlighted}
        walkingEnabled={walkingEnabled}
        routeCount={routeCount}
        stopCount={stopCount}
      />
    </div>
  );
}

/** Shows the arrivals for a route picked in the simple routes view. */
export function NearbySimpleRouteArrivalsComp() {
  const {
    handleDirectionsSelection,
    currentLocation,
    walkingEnabled,
    handleWalkingRouteChanged,
    handleRouteInfoChanged,
    handleRouteInfoStopHighlighted,
  } = useOutletContext<NearbyViewComponentOutletContextProps>();

  return (
    <NearbySimpleRouteArrivals
      onSelectionChanged={handleDirectionsSelection}
      currentLocation={currentLocation}
      walkingEnabled={walkingEnabled}
      onWalkingRouteChanged={handleWalkingRouteChanged}
      onRouteInfoChanged={handleRouteInfoChanged}
      onRouteInfoStopHighlighted={handleRouteInfoStopHighlighted}
    />
  );
}

/**
 * Shows {@link NearbyDirections}, drawing the selection on the nearby map.
 * `showTripTimes` and `showTrip` are passed through and default to `false`.
 */
export function NearbyDirectionsComp({
  showTripTimes = false,
  showTrip = false,
}: {
  showTripTimes?: boolean;
  showTrip?: boolean;
}) {
  const { handleDirectionsSelection, handleDirectionsStopHighlighted } =
    useOutletContext<NearbyViewComponentOutletContextProps>();

  return (
    <NearbyDirections
      onSelectionChanged={handleDirectionsSelection}
      onStopHighlightChanged={handleDirectionsStopHighlighted}
      showTripTimes={showTripTimes}
      showTrip={showTrip}
    />
  );
}

/** Shows the routes that serve the stops near the search location. */
export function NearbyRoutesComponent() {
  const {
    currentLocation,
    nearbyRoutes,
    nearbyStops,
    radiusSize,
    handleRadiusSelectionChange,
  } = useOutletContext<NearbyViewComponentOutletContextProps>();

  const stopCount = nearbyStops?.location?.length;
  const routeCount = size(nearbyRoutes);

  return (
    <NearbyRoutes
      radiusSize={radiusSize}
      nearbyRoutes={nearbyRoutes}
      stopCount={stopCount}
      routeCount={routeCount}
      handleRadiusSelectionChange={handleRadiusSelectionChange}
    />
  );
}

/** Shows links to the nearby sections: explore, plan a trip and places. */
export function NearbyLauncher() {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t("nearbyPlaces.launcher.label")}
      className="transit-nearby-launcher"
    >
      <h2>{t("nearbyPlaces.launcher.title")}</h2>
      <Link to="/nearby/simple-routes" className="transit-nearby-tile">
        <FontAwesome name="compass" aria-hidden="true" />
        <span>
          <strong>{t("nearbyPlaces.launcher.explore")}</strong>
          <small>{t("nearbyPlaces.launcher.exploreHint")}</small>
        </span>
        <FontAwesome name="chevron-right" aria-hidden="true" />
      </Link>
      <Link to="/nearby/planner" className="transit-nearby-tile">
        <FontAwesome name="exchange" aria-hidden="true" />
        <span>
          <strong>{t("nearbyPlaces.launcher.planner")}</strong>
          <small>{t("nearbyPlaces.launcher.plannerHint")}</small>
        </span>
        <FontAwesome name="chevron-right" aria-hidden="true" />
      </Link>
      <Link to="/nearby/places" className="transit-nearby-tile">
        <FontAwesome name="map-marker" aria-hidden="true" />
        <span>
          <strong>{t("nearbyPlaces.launcher.places")}</strong>
          <small>{t("nearbyPlaces.launcher.placesHint")}</small>
        </span>
        <FontAwesome name="chevron-right" aria-hidden="true" />
      </Link>
    </nav>
  );
}
