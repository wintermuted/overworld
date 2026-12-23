import PlacesHelp from "./PlacesHelp";
import mapboxgl, { Map } from "mapbox-gl";
import { Feature, LineString } from "geojson";
import {
  clearWalkingCache,
  setWalkingAccessToken,
} from "../../../api/mapbox/walking";
import { showWalkingRoute } from "../util/mapbox/walkingRoute";
import { useFeatureFlags } from "../../../component/feature-flags/FeatureFlags";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  NearbyLauncher,
  NearbyViewComponentOutletContextProps,
} from "./NearbyOutletViews";
import { Outlet, useLocation, useMatch, useNavigate } from "react-router-dom";
import { getNearbyRouteIds, getStopLocations } from "@overworld/trimet-client";
import { getNearbyMapZoom } from "../util/mapbox/mapZoom";
import NearbyMapV2 from "./NearbyMapV2";
import "./NearbyViewComponent.scss";
import { initializeMap } from "../util/mapbox/initializeMap";
import {
  highlightNearbyStop,
  removeStopLocationLayers,
  setNearbyStops,
  showStopDetailMarker,
} from "../util/mapbox/stopLocationMarker.util";
import { ArrivalLocation } from "../../../api/trimet/interfaces/arrivals";
import {
  DirectionsSelection,
  highlightDirectionsStop,
  showDirectionsSelection,
} from "../util/mapbox/directionsSelection";
import { TrimetRoute as DetailedRoute } from "../../../api/trimet/interfaces/routes";
import {
  highlightRouteInfoStop,
  showRouteInfo,
} from "../util/mapbox/routeInfo";
import { stopDetailUrl } from "../util/stopNavigation";
import { TopNavBar } from "./common/TopNavBar";
import NearbyVehicles from "./NearbyVehicles";
import { useVehiclePositions } from "../util/useVehiclePositions";
import { VehiclePosition } from "../../../api/trimet/interfaces/vehicles";
import FollowedVehicleTrip from "./FollowedVehicleTrip";
import { VehicleFollowView } from "../util/mapbox/vehicleLayer";

import {
  DEFAULT_RADIUS,
  SERVICE_AREA_CENTER,
  SERVICE_AREA_ZOOM,
} from "./nearbyViewSettings";
import {
  nearestChoice,
  RADIUS_CHOICES,
  useDistanceChoices,
} from "../util/distanceChoices";
import useNearbyPlacesDiscovery from "./useNearbyPlacesDiscovery";
import { useNearbyLocation, useNearbyStopsData } from "./useNearbyLocation";
import { useNearbyMapHandlers, useNearbyMapLayers } from "./useNearbyMapLayers";
import {
  NearbySidebarAlert,
  NearbySidebarSkeleton,
  nearbySectionBackTo,
  readNearbyRoute,
} from "./NearbySidebarStatus";
import {
  NearbyPlacesLayers,
  NearbyPlacesSidebar,
} from "./NearbyPlacesDiscovery";
import NearbyAreaSearch from "./NearbyAreaSearch";

export {
  NearbyTripPlannerComponent,
  NearbyStopDetailComponent,
  NearbyStopsComponent,
  NearbySimpleRoutesComp,
  NearbySimpleRouteArrivalsComp,
  NearbyDirectionsComp,
  NearbyRoutesComponent,
} from "./NearbyOutletViews";
export type { NearbyViewComponentOutletContextProps } from "./NearbyOutletViews";

/**
 * Shows the nearby transit page: a sidebar for the current nearby view (the
 * launcher, nearby stops and routes, the trip planner, places or a followed
 * vehicle) beside the map with live vehicles.
 *
 * Finds the user's location or a map point, loads nearby stops and routes
 * within the chosen radius, and keeps the map layers in step with the URL.
 */
export default function NearbyViewComponent() {
  const { t } = useTranslation();
  const mapContainerRef = useRef(null);
  const mapRef = useRef<Map>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const placeDetail = useMatch("/nearby/places/:placeId");
  const selectedPlaceId = placeDetail?.params.placeId;
  const {
    searchParams,
    isLanding,
    isExplore,
    isPlanner,
    isPlaces,
    isChoosingDirectionStop,
    isDirections,
    isRouteInfo,
    isStopDetail,
    fromHome,
  } = readNearbyRoute(location.pathname, location.search, Boolean(placeDetail));
  const canCenterOnDevice =
    !isLanding && !isPlanner && !isPlaces && !isStopDetail;
  // The radius is in feet. A radius chosen in one language's units becomes
  // the nearest one offered in the current language's units.
  const radiusChoices = useDistanceChoices(RADIUS_CHOICES);
  const [chosenRadius, setRadiusSize] = useState<number>(DEFAULT_RADIUS);
  const radiusSize = nearestChoice(chosenRadius, radiusChoices);
  const nearbyZoomRef = useRef(getNearbyMapZoom(radiusSize));
  const {
    userLocation,
    setUserLocation,
    searchMode,
    searchPointName,
    locationError,
    isLocating,
    locate,
    searchMapCenter,
    searchAround,
  } = useNearbyLocation(mapRef, nearbyZoomRef, canCenterOnDevice);
  const {
    nearbyStops,
    nearbyRoutes,
    nearestStop,
    nearbyDataError,
    isNearbyDataLoading,
    retry: handleNearbyDataRetry,
  } = useNearbyStopsData(mapRef, userLocation, radiusSize, {
    isLanding,
    isPlanner,
    isPlaces,
    fromHome,
  });
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [vehiclesEnabled, setVehiclesEnabled] = useState(true);
  const [vehicleMapError, setVehicleMapError] = useState(false);
  const [vehicleLayerAttempt, setVehicleLayerAttempt] = useState(0);
  const [following, setFollowing] = useState<
    VehiclePosition & { referrer: string }
  >();
  const followCameraEpoch = useRef(0);
  const followActive = useRef(false);
  const [followView, setFollowView] = useState<VehicleFollowView>("north-up");
  const vehicleMap = isMapLoaded ? mapRef.current : undefined;
  const vehicleFeed = useVehiclePositions(
    vehicleMap,
    vehiclesEnabled,
    following?.id,
  );
  const handleVehicleFollow = useCallback(
    (vehicle: VehiclePosition) => {
      followCameraEpoch.current += 1;
      followActive.current = true;
      setFollowing({
        ...vehicle,
        referrer: `${location.pathname}${location.search}${location.hash}`,
      });
      setVehiclesEnabled(true);
    },
    [location.pathname, location.search, location.hash],
  );
  function stopFollowing() {
    followActive.current = false;
    setFollowing(undefined);
  }
  const { walkingEnabled } = useFeatureFlags();
  const places = useNearbyPlacesDiscovery(
    mapRef,
    isMapLoaded,
    isPlaces,
    selectedPlaceId,
  );
  const { retainedViewSearch, placesScope, discoverPlacesAlongTrip } = places;

  useEffect(() => () => clearWalkingCache(), []);

  const currentLocation = [
    userLocation?.coords?.longitude,
    userLocation?.coords?.latitude,
  ];

  const nearbyRouteIds = useMemo(
    () => nearbyRoutes && getNearbyRouteIds(nearbyRoutes),
    [nearbyRoutes],
  );
  const stopLocations = nearbyStops && getStopLocations(nearbyStops);
  const handleStopMarkerClick = useNearbyMapLayers({
    mapRef,
    isMapLoaded,
    nearbyStops,
    nearbyRoutes,
    nearbyRouteIds,
    stopLocations,
    userLocation,
    setUserLocation,
    searchMode,
    radiusSize,
    isLanding,
    isPlanner,
    isPlaces,
    isChoosingDirectionStop,
    isDirections,
    isRouteInfo,
    following,
  });

  function initializeMapboxMap() {
    mapRef.current = initializeMap(
      SERVICE_AREA_CENTER[0],
      SERVICE_AREA_CENTER[1],
      mapContainerRef,
      isPlaces ? 12 : isStopDetail ? nearbyZoomRef.current : SERVICE_AREA_ZOOM,
    );
    setWalkingAccessToken(mapboxgl.accessToken);
    mapRef.current.on("load", () => {
      setIsMapLoaded(true);
    });
  }

  function handleRadiusSelectionChange(e) {
    const radius = Number(e.target.value);
    setRadiusSize(radius);
    nearbyZoomRef.current = getNearbyMapZoom(radius);
    mapRef.current?.setZoom(nearbyZoomRef.current);
  }

  const flyToCenter = useCallback((lng: number, lat: number) => {
    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [lng, lat],
        essential: true, // this animation is considered essential with respect to prefers-reduced-motion
      });
    }
  }, []);

  const handleStopOpened = useCallback(
    (stopLocation: ArrivalLocation) => {
      if (!isMapLoaded || !mapRef.current) return;
      const cleanup = showStopDetailMarker(mapRef.current, stopLocation);
      flyToCenter(stopLocation.lng, stopLocation.lat);
      return cleanup;
    },
    [flyToCenter, isMapLoaded],
  );

  const {
    handleDirectionsSelection,
    handleDirectionsStopHighlighted,
    handleNearbyStopHighlighted,
    handleWalkingRouteChanged,
    handleRouteInfoStopHighlighted,
  } = useNearbyMapHandlers(mapRef);
  const handleRouteInfoChanged = useCallback(
    (route: DetailedRoute, onError: () => void) => {
      const epoch = followCameraEpoch.current;
      const isActive = () => !followActive.current;
      return showRouteInfo(
        mapRef.current,
        route,
        onError,
        (stopId) =>
          navigate(
            stopDetailUrl(
              stopId,
              `${location.pathname}${location.search}${location.hash}`,
            ),
          ),
        () => isActive() && epoch === followCameraEpoch.current,
        isActive,
      );
    },
    [navigate, location.pathname, location.search, location.hash],
  );
  function handleSimpleRoutesOpened() {
    console.info("simple routes opened");
    if (!mapRef.current || !stopLocations || !nearbyRouteIds) return;
    mapRef.current = removeStopLocationLayers(mapRef.current);
    mapRef.current = setNearbyStops(
      mapRef.current,
      stopLocations,
      handleStopMarkerClick,
    );
  }

  const [plannerFooter, setPlannerFooter] = useState<HTMLDivElement>();
  const bindPlannerFooter = useCallback((element: HTMLDivElement | null) => {
    setPlannerFooter(element ?? undefined);
  }, []);

  const context: NearbyViewComponentOutletContextProps = {
    plannerMap: isMapLoaded ? mapRef.current : undefined,
    plannerMapSuspended: Boolean(following),
    plannerFooter,
    currentLocation,
    nearbyRoutes,
    nearbyStops,
    radiusSize,
    handleRadiusSelectionChange,
    initializeMap: initializeMapboxMap,
    handleStopOpened,
    handleDirectionsSelection,
    handleDirectionsStopHighlighted,
    handleNearbyStopHighlighted,
    handleSimpleRoutesOpened,
    walkingEnabled,
    handleWalkingRouteChanged,
    handleRouteInfoChanged,
    handleRouteInfoStopHighlighted,
    discoverPlacesAlongTrip,
  };

  const waitingForLocation = !userLocation && isLocating;
  const sidebarLoadingMessage = waitingForLocation
    ? t("nearbyPlaces.view.findingLocation")
    : isNearbyDataLoading || (userLocation && !nearbyStops && !nearbyDataError)
      ? t("nearbyPlaces.view.loadingStops")
      : nearbyStops && !isMapLoaded
        ? t("nearbyPlaces.view.preparingResults")
        : undefined;
  const canShowNearbyResults =
    !nearbyDataError &&
    !sidebarLoadingMessage &&
    isMapLoaded &&
    Boolean(nearbyStops);
  const sectionTitle = isPlaces
    ? t("nearbyPlaces.view.places")
    : isPlanner
      ? t("nearbyPlaces.view.planner")
      : isExplore && !(isRouteInfo && canShowNearbyResults)
        ? t("nearbyPlaces.view.explore")
        : undefined;
  const sectionBackTo = nearbySectionBackTo(
    searchParams,
    isPlanner,
    selectedPlaceId,
    retainedViewSearch,
  );

  return (
    <div className="transit-container transit-nearby-view">
      <div className="transit-columns transit-nearby-layout">
        <div className="transit-column transit-nearby-sidebar">
          <div
            key={
              isLanding
                ? "landing"
                : isPlanner
                  ? "planner"
                  : isPlaces
                    ? "places"
                    : "explore"
            }
            className="transit-nearby-results"
            role="region"
            aria-label={
              isPlaces
                ? t("nearbyPlaces.view.placesRegion")
                : t("nearbyPlaces.view.transitRegion")
            }
            tabIndex={0}
          >
            {sectionTitle && !following && (
              <TopNavBar
                id={sectionTitle}
                backTo={sectionBackTo}
                action={
                  isPlaces && (
                    <PlacesHelp
                      label={t("nearbyPlaces.view.places")}
                      text={t("nearbyPlaces.view.placesHelp")}
                    />
                  )
                }
              />
            )}
            {locationError &&
              !isLanding &&
              !isPlanner &&
              !isPlaces &&
              !following && (
                <NearbySidebarAlert
                  message={t("nearbyPlaces.view.locationError")}
                  actionLabel={t("nearbyPlaces.view.retryLocation")}
                  onAction={() => void locate()}
                />
              )}
            {isPlanner && (
              <div hidden={Boolean(following)}>
                <Outlet context={context} />
              </div>
            )}
            {following && (
              <FollowedVehicleTrip
                selection={following}
                feed={vehicleFeed}
                view={followView}
                onViewChange={setFollowView}
                backTo={following.referrer}
                onBack={stopFollowing}
              />
            )}
            {!isPlanner && (!following || isRouteInfo) && (
              <div hidden={Boolean(following)}>
                {!isLanding && !isStopDetail && (
                  <NearbyAreaSearch
                    onChoose={searchAround}
                    placesMode={isPlaces}
                    location={userLocation}
                    chosen={searchPointName}
                  />
                )}
                {isLanding ? (
                  <NearbyLauncher />
                ) : isPlaces ? (
                  <NearbyPlacesSidebar
                    discovery={places}
                    selectedPlaceId={selectedPlaceId}
                    currentLocation={currentLocation}
                    searchMode={searchMode}
                  />
                ) : isStopDetail ? (
                  <Outlet context={context} />
                ) : nearbyDataError ? (
                  <NearbySidebarAlert
                    message={t("nearbyPlaces.view.stopsError")}
                    actionLabel={t("nearbyPlaces.view.retry")}
                    onAction={handleNearbyDataRetry}
                  />
                ) : sidebarLoadingMessage ? (
                  <NearbySidebarSkeleton message={sidebarLoadingMessage} />
                ) : canShowNearbyResults ? (
                  <Outlet context={context} />
                ) : null}
              </div>
            )}
          </div>
          {isPlanner && (
            <div
              hidden={Boolean(following)}
              className="transit-nearby-planner-footer"
              ref={bindPlannerFooter}
            />
          )}
        </div>
        <div className="transit-column transit-column-9 transit-nearby-map-panel">
          {isPlaces && isMapLoaded && (
            <NearbyPlacesLayers
              discovery={places}
              map={mapRef.current}
              selectedPlaceId={selectedPlaceId}
            />
          )}
          {/* Keep the map owner last so overlay cleanups run before map.remove(). */}
          <NearbyMapV2
            initializeMap={initializeMapboxMap}
            mapRef={mapRef}
            mapContainerRef={mapContainerRef}
            onSearchArea={() => searchMapCenter("area")}
            onDropPin={() => searchMapCenter("pin")}
            onFindMe={() => void locate()}
            radiusSize={radiusSize}
            onRadiusChange={handleRadiusSelectionChange}
            isLocating={isLocating}
            locationError={locationError}
            isMapLoading={!isMapLoaded}
            searchMode={searchMode}
            searchAreaName={searchPointName ?? nearestStop}
            placesMode={isPlaces}
            placesScope={placesScope}
            vehiclesEnabled={vehiclesEnabled}
            onVehiclesToggle={() => {
              if (vehiclesEnabled) stopFollowing();
              setVehiclesEnabled((value) => !value);
              setVehicleMapError(false);
            }}
            vehicleFeed={vehicleFeed}
            vehicleMapError={vehicleMapError}
            onVehiclesRetry={() => {
              setVehicleLayerAttempt((value) => value + 1);
              vehicleFeed.retry();
            }}
          >
            {vehicleMap && vehiclesEnabled && (
              <NearbyVehicles
                key={vehicleLayerAttempt}
                map={vehicleMap}
                vehicles={vehicleFeed.vehicles}
                onError={setVehicleMapError}
                onFollow={handleVehicleFollow}
                following={following}
                followView={followView}
              />
            )}
          </NearbyMapV2>
        </div>
      </div>
    </div>
  );
}
