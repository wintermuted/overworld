import React, { useEffect } from "react";
import { Button } from "@wintermuted/ui-react";
import FontAwesome from "react-fontawesome";
import { Trans, useTranslation } from "react-i18next";
import { useTimeDisplay } from "@overworld/ui";
import { SearchRadiusSelection } from "./SearchRadiusSelection";
import { VehicleFeed } from "../util/useVehiclePositions";
import { PlacesScope, placesScopeName } from "../util/placeLabels";
import PlacesLoadStatus from "./PlacesLoadStatus";
import { vehicleFeedMessageText } from "../../../i18n/errorText";

/** A map position as `[longitude, latitude]`, despite the name. */
export type LatLngCoords = number[];

/** Props for {@link NearbyMapV2}. */
interface Props {
  /** A ref holding the Mapbox map that `initializeMap` creates. */
  mapRef: any;
  /** A ref to attach to the element the map renders into. */
  mapContainerRef: any;
  /** Called once on mount to create the map and store it in `mapRef`. */
  initializeMap: () => void;
  /** Called when the user asks to search for stops around the map center. */
  onSearchArea: () => void;
  /** Called when the user drops a pin at the map center to search around it. */
  onDropPin: () => void;
  /** Called when the user asks to search near their current location. */
  onFindMe: () => void;
  /** The selected search radius, in feet. */
  radiusSize: number;
  /** Called when the user picks a different search radius. */
  onRadiusChange: React.ChangeEventHandler<HTMLSelectElement>;
  /** Whether the user's current location is being looked up. */
  isLocating: boolean;
  /**
   * Whether the user's current location could not be found. Defaults to
   * `false`.
   */
  locationError?: boolean;
  /** Whether the map is still loading; shows a placeholder while it is. */
  isMapLoading: boolean;
  /**
   * What the current search is centered on.
   *
   * - `none`: nothing has been searched yet.
   * - `device`: the user's current location.
   * - `area`: the map center.
   * - `pin`: a pin the user dropped.
   * - `place`: a stop or place the user chose by name.
   */
  searchMode: "none" | "device" | "area" | "pin" | "place";
  /**
   * The name that says where the search is: the chosen stop or place in
   * `place` mode, or the stop nearest the map center or pin. Without it, the
   * status only says "Map center" or "Dropped pin".
   */
  searchAreaName?: string;
  /** Whether live vehicle positions are shown on the map. */
  vehiclesEnabled: boolean;
  /** Called when the user turns vehicle positions on or off. */
  onVehiclesToggle: () => void;
  /** The live vehicle position feed, used for the vehicle status message. */
  vehicleFeed: VehicleFeed;
  /** Whether the vehicle symbols could not be drawn on the map. */
  vehicleMapError: boolean;
  /** Called when the user asks to retry loading vehicle positions. */
  onVehiclesRetry: () => void;
  /** Content shown in the vehicle status bar while vehicles are shown. */
  children?: React.ReactNode;
  /**
   * Whether the map is showing places rather than stops, which hides the
   * stop search controls. Defaults to `false`.
   */
  placesMode?: boolean;
  /**
   * Which places are shown, for the status label in places mode. Defaults to
   * `"map area"`.
   */
  placesScope?: PlacesScope;
}

/** Shows a loading placeholder over the map with a status message. */
export function NearbyMapSkeleton({ message }: { message: string }) {
  return (
    <div className="transit-nearby-map-skeleton" role="status">
      <span>{message}</span>
    </div>
  );
}

/**
 * Shows the nearby map with controls to search an area, drop a pin, find the
 * user's location, change the search radius and toggle live vehicles.
 *
 * Creates the map on mount, resizes it with its container and removes it on
 * unmount.
 */
function NearbyMapV2({
  initializeMap,
  mapContainerRef,
  mapRef,
  onSearchArea,
  onDropPin,
  onFindMe,
  radiusSize,
  onRadiusChange,
  isLocating,
  locationError = false,
  isMapLoading,
  searchMode,
  searchAreaName,
  vehiclesEnabled,
  onVehiclesToggle,
  vehicleFeed,
  vehicleMapError,
  onVehiclesRetry,
  children,
  placesMode = false,
  placesScope = "map area",
}: Props) {
  const { t } = useTranslation();
  const { formatTime } = useTimeDisplay();
  // Initialize Map
  useEffect(() => {
    initializeMap();
    const map = mapRef.current;
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(mapContainerRef.current);
    return () => {
      observer.disconnect();
      map.remove();
    };
  }, []);

  // Mapbox names its canvas "Map". Point screen-reader users to the list
  // that has the same content.
  const mapLabel = placesMode
    ? t("nearbyPlaces.map.placesLabel")
    : t("nearbyPlaces.map.transitLabel");
  useEffect(() => {
    mapRef.current?.getCanvas?.()?.setAttribute("aria-label", mapLabel);
  }, [mapRef, mapLabel]);

  const vehicleProblem =
    vehicleMapError ||
    vehicleFeed.status === "error" ||
    vehicleFeed.status === "delayed";
  const vehicleStatus = {
    loading: t("nearbyPlaces.map.vehiclesLoading"),
    current: t("nearbyPlaces.map.vehiclesCurrent"),
    empty: t("nearbyPlaces.map.vehiclesEmpty"),
    delayed: t("nearbyPlaces.map.vehiclesDelayed"),
    error: t("nearbyPlaces.map.vehiclesError"),
    paused: t("nearbyPlaces.map.vehiclesPaused"),
  };
  const vehicleMessage = vehicleMapError
    ? t("nearbyPlaces.map.vehicleSymbolsError")
    : vehicleFeed.messageCode
      ? vehicleFeedMessageText(t, vehicleFeed.messageCode)
      : vehicleStatus[vehicleFeed.status];
  const locationLabel = t("nearbyPlaces.map.currentLocation");
  const namedSearchKey =
    searchMode === "place"
      ? "nearbyPlaces.map.nearPlace"
      : searchMode === "area"
        ? "nearbyPlaces.map.mapCenterNear"
        : searchMode === "pin"
          ? "nearbyPlaces.map.droppedPinNear"
          : undefined;

  return (
    <div className="transit-nearby-map">
      <div className="transit-nearby-map-stage">
        <div className="transit-nearby-map-canvas" ref={mapContainerRef} />
        {isMapLoading && (
          <NearbyMapSkeleton message={t("nearbyPlaces.map.loading")} />
        )}
      </div>
      <div className="sidebar transit-nearby-map-controls">
        <span className="transit-map-location-status" role="status">
          <FontAwesome
            name={
              searchMode === "pin" || searchMode === "place"
                ? "map-marker"
                : searchMode === "device"
                  ? "location-arrow"
                  : "map"
            }
            aria-hidden="true"
          />
          {placesMode ? (
            t("nearbyPlaces.map.placesIn", {
              area: placesScopeName(t, placesScope),
            })
          ) : namedSearchKey && searchAreaName ? (
            <span>
              <Trans
                t={t}
                i18nKey={namedSearchKey}
                values={{ name: searchAreaName }}
                components={{ name: <span translate="no" /> }}
              />
            </span>
          ) : searchMode === "pin" ? (
            t("nearbyPlaces.map.droppedPin")
          ) : searchMode === "area" ? (
            t("nearbyPlaces.map.mapCenter")
          ) : searchMode === "device" ? (
            t("nearbyPlaces.map.nearMe")
          ) : (
            t("nearbyPlaces.map.chooseArea")
          )}
        </span>
        <div className="transit-nearby-map-actions">
          <Button
            type="button"
            variant={vehiclesEnabled ? "primary" : "secondary"}
            className="transit-map-vehicles-toggle"
            aria-pressed={vehiclesEnabled}
            onClick={onVehiclesToggle}
          >
            <FontAwesome name="bus" aria-hidden="true" />{" "}
            {t("nearbyPlaces.map.vehicles")}
          </Button>
          {!placesMode && (
            <SearchRadiusSelection
              compact
              radiusSize={radiusSize}
              handleRadiusSelectionChange={onRadiusChange}
            />
          )}
          {!placesMode && (
            <Button
              type="button"
              variant="secondary"
              className="transit-map-control-button"
              onClick={onSearchArea}
              title={t("nearbyPlaces.map.searchArea")}
              aria-label={t("nearbyPlaces.map.searchArea")}
            >
              <FontAwesome name="search" aria-hidden="true" />
            </Button>
          )}
          {!placesMode && (
            <Button
              type="button"
              variant="secondary"
              className="transit-map-control-button"
              onClick={onDropPin}
              title={t("nearbyPlaces.map.dropPin")}
              aria-label={t("nearbyPlaces.map.dropPin")}
            >
              <FontAwesome name="map-marker" aria-hidden="true" />
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            className="transit-map-control-button"
            onClick={onFindMe}
            disabled={isLocating}
            title={t("nearbyPlaces.map.findMe")}
            aria-label={
              isLocating
                ? t("nearbyPlaces.map.finding")
                : t("nearbyPlaces.map.findMe")
            }
          >
            <FontAwesome
              name={isLocating ? "spinner" : "location-arrow"}
              spin={isLocating}
              aria-hidden="true"
            />
          </Button>
          <PlacesLoadStatus
            label={locationLabel}
            issues={
              locationError
                ? [
                    {
                      label: locationLabel,
                      message: t("nearbyPlaces.map.locationError"),
                      retry: onFindMe,
                    },
                  ]
                : []
            }
          />
        </div>
      </div>
      {vehiclesEnabled && (
        <div className="transit-vehicle-status">
          <span role="status">{vehicleMessage}</span>
          {vehicleFeed.updatedAt && !vehicleMapError && (
            <small>
              <Trans
                t={t}
                i18nKey="nearbyPlaces.map.updated"
                values={{
                  time: formatTime(vehicleFeed.updatedAt, undefined, true),
                }}
                components={{
                  time: (
                    <time
                      dateTime={new Date(vehicleFeed.updatedAt).toISOString()}
                      translate="no"
                    />
                  ),
                }}
              />
            </small>
          )}
          {vehicleProblem && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onVehiclesRetry}
            >
              {t("nearbyPlaces.map.retryVehicles")}
            </Button>
          )}
          {children}
          <span className="transit-vehicle-legend">
            <span className="wm-sr-only">{t("nearbyPlaces.map.legend")} </span>
            <FontAwesome name="bus" aria-hidden="true" />{" "}
            {t("nearbyPlaces.map.bus")}
            <FontAwesome name="train" aria-hidden="true" />{" "}
            {t("nearbyPlaces.map.train")}
          </span>
        </div>
      )}
    </div>
  );
}

export default NearbyMapV2;
