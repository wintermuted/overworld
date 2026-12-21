import { Map as MapboxMap } from "mapbox-gl";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useTimeDisplay } from "@overworld/ui";
import { Button, Select } from "@wintermuted/ui-react";
import { ROUTE_DISPLAY } from "../../../api/trimet/constants";
import { VehiclePosition } from "../../../api/trimet/interfaces/vehicles";
import {
  createVehicleLayer,
  VehicleFollowView,
} from "../util/mapbox/vehicleLayer";

/**
 * Shows live vehicle positions on the map and a picker that opens a chosen
 * vehicle's details.
 *
 * The map layer calls `onFollow` when the user follows a vehicle, and
 * `onError` with `true` when the layer fails. When `following` is set, the
 * camera tracks that vehicle using `followView`. Vehicle report times follow
 * the reader's time display settings.
 */
export default function NearbyVehicles({
  map,
  vehicles,
  onError,
  onFollow,
  following,
  followView,
}: {
  map: MapboxMap;
  vehicles: VehiclePosition[];
  onError: (failed: boolean) => void;
  onFollow: (vehicle: VehiclePosition) => void;
  following?: Pick<VehiclePosition, "id" | "tripId">;
  followView: VehicleFollowView;
}) {
  const { t } = useTranslation();
  const { formatTime } = useTimeDisplay();
  const formatTimeRef = useRef(formatTime);
  const layer = useRef<ReturnType<typeof createVehicleLayer>>(undefined);
  const [selectedId, setSelectedId] = useState("");
  const selectedIsAvailable = vehicles.some(
    (vehicle) => vehicle.id === selectedId,
  );
  useEffect(() => {
    formatTimeRef.current = formatTime;
  }, [formatTime]);
  useEffect(() => {
    layer.current = createVehicleLayer(map, onError, onFollow, (time) =>
      formatTimeRef.current(time, undefined, true),
    );
    return () => {
      layer.current?.dispose();
      layer.current = undefined;
    };
  }, [map, onError, onFollow]);
  useEffect(() => {
    layer.current?.update(vehicles);
  }, [vehicles]);
  useEffect(() => {
    layer.current?.follow(following, followView);
  }, [following, followView]);
  return (
    <div className="transit-vehicle-picker">
      <Select
        aria-label={t("nearbyStops.vehicles.label")}
        value={selectedIsAvailable ? selectedId : ""}
        onChange={(event) => setSelectedId(event.target.value)}
        disabled={!vehicles.length}
      >
        <option value="">{t("nearbyStops.vehicles.choose")}</option>
        {vehicles.map((vehicle) => {
          const route =
            vehicle.routeNumber &&
            (ROUTE_DISPLAY[vehicle.routeNumber] ||
              t("nearbyStops.vehicles.route", { route: vehicle.routeNumber }));
          const name =
            vehicle.type === "bus"
              ? t("nearbyStops.vehicles.bus", { id: vehicle.id })
              : t("nearbyStops.vehicles.train", { id: vehicle.id });
          return (
            <option key={vehicle.id} value={vehicle.id}>
              {[route, name, vehicle.destination].filter(Boolean).join(" — ")}
            </option>
          );
        })}
      </Select>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={!selectedIsAvailable}
        onClick={(event) =>
          layer.current?.openDetails(selectedId, event.currentTarget)
        }
      >
        {t("nearbyStops.vehicles.details")}
      </Button>
    </div>
  );
}
