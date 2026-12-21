import React, { useEffect, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";
import { VehicleTripProgress } from "@overworld/ui/vehicles";
import { ROUTE_DISPLAY } from "../../../api/trimet/constants";
import type { VehiclePosition } from "../../../api/trimet/interfaces/vehicles";
import type { VehicleFeed } from "../util/useVehiclePositions";
import { useVehicleTrip } from "../util/useVehicleTrip";
import type { VehicleFollowView } from "../util/mapbox/vehicleLayer";
import { TopNavBar } from "./common/TopNavBar";

export { vehicleTripLegs } from "@overworld/trimet-client";

/**
 * Shows the trip progress of a followed vehicle, with a back button, and
 * keeps it updated from the live vehicle feed until the trip ends.
 *
 * Trip data is fetched only while the vehicle is still on the selected trip
 * and the feed isn't paused.
 */
export default function FollowedVehicleTrip({
  selection,
  feed,
  view,
  onViewChange,
  backTo,
  onBack,
}: {
  selection: VehiclePosition;
  feed: VehicleFeed;
  view: VehicleFollowView;
  onViewChange: (view: VehicleFollowView) => void;
  backTo: string;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const vehicle = feed.vehicles.find((entry) => entry.id === selection.id);
  const ended = Boolean(vehicle?.tripId && vehicle.tripId !== selection.tripId);
  const tracking = Boolean(vehicle && vehicle.tripId === selection.tripId);
  const result = useVehicleTrip(
    selection.blockId || "",
    selection.tripId || "",
    feed.updatedAt,
    tracking &&
      !ended &&
      feed.status !== "paused" &&
      Boolean(selection.blockId && selection.tripId),
  );
  const routeName = ROUTE_DISPLAY[selection.routeNumber];
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    section.current
      ?.querySelector<HTMLElement>(".transit-detail-back")
      ?.focus({ preventScroll: true });
  }, [selection.id, selection.tripId]);
  return (
    <VehicleTripProgress
      selection={selection}
      vehicle={vehicle}
      tracking={tracking}
      ended={ended}
      paused={feed.status === "paused"}
      result={result}
      view={view}
      onViewChange={onViewChange}
      sectionRef={section}
      timeZone="America/Los_Angeles"
      header={
        <TopNavBar
          id={
            routeName ? (
              <Trans
                i18nKey="nearbyStops.followedVehicle.title"
                values={{ name: routeName }}
                components={{ data: <span translate="no" /> }}
              />
            ) : selection.routeNumber ? (
              t("nearbyStops.followedVehicle.route", {
                route: selection.routeNumber,
              })
            ) : (
              t("nearbyStops.followedVehicle.vehicle")
            )
          }
          backTo={backTo}
          onBack={onBack}
        />
      }
    />
  );
}
