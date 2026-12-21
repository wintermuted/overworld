import React, { useEffect } from "react";
import { Button } from "@wintermuted/ui-react";
import FontAwesome from "react-fontawesome";
import { SearchRadiusSelection } from "./SearchRadiusSelection";
import { VehicleFeed } from "../util/useVehiclePositions";
import PlacesLoadStatus from "./PlacesLoadStatus";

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
   */
  searchMode: "none" | "device" | "area" | "pin";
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
  placesScope?: "map area" | "saved view" | "trip corridor";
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
  vehiclesEnabled,
  onVehiclesToggle,
  vehicleFeed,
  vehicleMapError,
  onVehiclesRetry,
  children,
  placesMode = false,
  placesScope = "map area",
}: Props) {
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

  const vehicleProblem =
    vehicleMapError ||
    vehicleFeed.status === "error" ||
    vehicleFeed.status === "delayed";
  const vehicleMessage = vehicleMapError
    ? "Vehicle symbols could not be displayed."
    : vehicleFeed.message ||
      {
        loading: "Loading vehicle positions...",
        current: "Reported vehicle positions",
        empty: "No vehicles in this view.",
        delayed: "Waiting for fresh vehicle reports.",
        error: "Vehicle updates are unavailable.",
        paused: "Vehicle updates paused.",
      }[vehicleFeed.status];

  return (
    <div className="transit-nearby-map">
      <div className="transit-nearby-map-stage">
        <div className="transit-nearby-map-canvas" ref={mapContainerRef} />
        {isMapLoading && <NearbyMapSkeleton message="Loading map…" />}
      </div>
      <div className="sidebar transit-nearby-map-controls">
        <span className="transit-map-location-status" role="status">
          <FontAwesome
            name={
              searchMode === "pin"
                ? "map-marker"
                : searchMode === "device"
                  ? "location-arrow"
                  : "map"
            }
            aria-hidden="true"
          />
          {placesMode
            ? `Places in ${placesScope}`
            : searchMode === "pin"
              ? "Dropped pin"
              : searchMode === "area"
                ? "Map center"
                : searchMode === "device"
                  ? "Near me"
                  : "Choose area"}
        </span>
        <div className="transit-nearby-map-actions">
          <Button
            type="button"
            variant={vehiclesEnabled ? "primary" : "secondary"}
            className="transit-map-vehicles-toggle"
            aria-pressed={vehiclesEnabled}
            onClick={onVehiclesToggle}
          >
            <FontAwesome name="bus" aria-hidden="true" /> Vehicles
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
              title="Search this area"
              aria-label="Search this area"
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
              title="Drop a pin at the map center"
              aria-label="Drop a pin at the map center"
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
            title="Find near me"
            aria-label={isLocating ? "Finding your location" : "Find near me"}
          >
            <FontAwesome
              name={isLocating ? "spinner" : "location-arrow"}
              spin={isLocating}
              aria-hidden="true"
            />
          </Button>
          <PlacesLoadStatus
            label="Current location"
            issues={
              locationError
                ? [
                    {
                      label: "Current location",
                      message:
                        "Current location is unavailable. Check browser permissions and retry, or keep browsing the map.",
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
              Updated{" "}
              <time dateTime={new Date(vehicleFeed.updatedAt).toISOString()}>
                {new Date(vehicleFeed.updatedAt).toLocaleTimeString([], {
                  hour: "numeric",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </time>
            </small>
          )}
          {vehicleProblem && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onVehiclesRetry}
            >
              Retry vehicles
            </Button>
          )}
          {children}
          <span className="transit-vehicle-legend">
            <span className="wm-sr-only">Vehicle symbols: </span>
            <FontAwesome name="bus" aria-hidden="true" /> Bus
            <FontAwesome name="train" aria-hidden="true" /> Train
          </span>
        </div>
      )}
    </div>
  );
}

export default NearbyMapV2;
