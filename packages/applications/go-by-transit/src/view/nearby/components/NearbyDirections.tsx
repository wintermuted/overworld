import { Button, FieldGroup } from "@wintermuted/ui-react";
import React, { useCallback, useEffect, useState } from "react";
import { UserText } from "@overworld/ui";
import { Trans, useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { getRouteByIdAndDirection } from "../../../api/trimet/routeConfig";
import { RouteDirectionStop } from "../../../api/trimet/interfaces/routes";
import { TopNavBar } from "./common/TopNavBar";
import { DirectionsSelection } from "../util/mapbox/directionsSelection";
import NearbyTripTimes from "./NearbyTripTimes";
import NearbyDestinationPicker from "./NearbyDestinationPicker";
import NearbyStopWithId from "./NearbyStopWithId";
import { stopMode, StopMode } from "../../../api/trimet/stopCatalog";
import "./NearbyRoutes.scss";

/**
 * The loading state of the stops for the selected route and direction. `key`
 * identifies the route and direction the state belongs to.
 *
 * - `loading`: the stops are being fetched.
 * - `error`: the stops could not be loaded.
 * - `ready`: the route's name, mode, direction name and stops, in route order.
 */
type RouteState =
  | { status: "loading"; key: string }
  | { status: "error"; key: string }
  | {
      status: "ready";
      key: string;
      name: string;
      mode?: StopMode;
      directionName: string;
      stops: RouteDirectionStop[];
    };

/**
 * Parses a URL query value as a stop, route or direction id.
 *
 * @param value - The query value, or `null` if it is missing.
 * @returns The id, or `null` if the value isn't a non-negative safe integer.
 */
function stopId(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) {
    return null;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/**
 * Shows directions along one route, read from the `route`, `direction`,
 * `from` and `to` URL query parameters: the boarding stop, a picker for the
 * destination stop and the trip times between them.
 *
 * With `showTripTimes` it shows only the trip times, and with `showTrip` only
 * the trip picked by the `departure` query parameter. Both default to `false`.
 * Fetches the route's stops from the TriMet API, and reports the selection
 * through `onSelectionChanged` so the map can draw it.
 */
export default function NearbyDirections({
  onSelectionChanged,
  onStopHighlightChanged,
  showTripTimes = false,
  showTrip = false,
}: {
  showTripTimes?: boolean;
  showTrip?: boolean;
  onStopHighlightChanged?: (stopId?: number) => void;
  onSelectionChanged: (
    selection: DirectionsSelection,
    onError: () => void,
  ) => void | (() => void);
}) {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const routeId = stopId(searchParams.get("route"));
  const direction = stopId(searchParams.get("direction"));
  const from = stopId(searchParams.get("from"));
  const to = stopId(searchParams.get("to"));
  const validRoute =
    routeId !== null && routeId > 0 && (direction === 0 || direction === 1);
  const key = `${routeId}-${direction}`;
  const [state, setState] = useState<RouteState>({ status: "loading", key });
  const [retry, setRetry] = useState(0);
  const [mapError, setMapError] = useState(false);
  const [mapRetry, setMapRetry] = useState(0);
  const [choosingDestination, setChoosingDestination] = useState(false);
  const changeDestination = useCallback(
    (stop: RouteDirectionStop) => {
      setChoosingDestination(false);
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          next.set("to", String(stop.locid));
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    if (!validRoute) {
      return;
    }
    let cancelled = false;
    setState({ status: "loading", key });
    getRouteByIdAndDirection(routeId, direction)
      .then((data) => {
        const route = data?.route?.find((item) => item.route === routeId);
        const routeDirection = route?.dir?.find(
          (item) => item.dir === direction,
        );
        if (!routeDirection?.stop?.length) {
          throw new Error("No stops available for this route and direction");
        }
        if (!cancelled) {
          setState({
            status: "ready",
            key,
            name: route.desc,
            mode: stopMode(route),
            directionName: routeDirection.desc,
            stops: [...routeDirection.stop].sort((a, b) => a.seq - b.seq),
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ status: "error", key });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [routeId, direction, validRoute, key, retry]);

  const route = state.key === key && state.status === "ready" ? state : null;
  const originIndex =
    route?.stops.findIndex((stop) => stop.locid === from) ?? -1;
  const destinationIndex =
    route?.stops.findIndex(
      (stop, index) => index > originIndex && stop.locid === to,
    ) ?? -1;
  const origin = route?.stops[originIndex];
  const destination = origin && route?.stops[destinationIndex];
  const showDestinationChoices = Boolean(destination && choosingDestination);
  useEffect(() => {
    setMapError(false);
    if (validRoute && origin) {
      return onSelectionChanged(
        {
          routeId,
          direction,
          origin,
          destination,
          ...(!showTripTimes && !showTrip
            ? {
                destinationStops: route.stops.slice(originIndex + 1),
                ...(showDestinationChoices
                  ? { showDestinationChoices: true }
                  : {}),
                onChooseDestination: changeDestination,
              }
            : {}),
        },
        () => setMapError(true),
      );
    }
  }, [
    routeId,
    direction,
    validRoute,
    origin,
    originIndex,
    destination,
    onSelectionChanged,
    mapRetry,
    route,
    showTripTimes,
    showTrip,
    changeDestination,
    showDestinationChoices,
  ]);

  if (!validRoute) {
    return (
      <div className="transit-directions">
        <TopNavBar id={t("nearbyDirections.shared.chooseDestination")} />
        <p role="alert">{t("nearbyDirections.directions.chooseRoute")}</p>
      </div>
    );
  }

  if (state.key !== key || state.status === "loading") {
    return (
      <div className="transit-directions">
        <TopNavBar id={t("nearbyDirections.shared.chooseDestination")} />
        <p role="status">{t("nearbyDirections.directions.loadingStops")}</p>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="transit-directions">
        <TopNavBar id={t("nearbyDirections.shared.chooseDestination")} />
        <p role="alert">{t("nearbyDirections.directions.loadError")}</p>
        <Button onClick={() => setRetry((value) => value + 1)}>
          {t("nearbyDirections.shared.tryAgain")}
        </Button>
      </div>
    );
  }

  const remainingStops = origin ? state.stops.slice(originIndex + 1) : [];
  const backTo = origin
    ? `/nearby/simple-routes/${routeId}?stop=${from}&direction=${direction}`
    : "/nearby/simple-routes";
  const selectionQuery = new URLSearchParams({
    route: String(routeId),
    direction: String(direction),
    from: String(from),
    to: String(to),
  }).toString();
  const selectionUrl = `/nearby/directions?${selectionQuery}`;

  if (showTripTimes || showTrip) {
    if (!origin || !destination) {
      return (
        <div className="transit-directions">
          <TopNavBar
            id={t("nearbyDirections.shared.tripTimes")}
            backTo={selectionUrl}
          />
          <p role="alert">
            {t("nearbyDirections.directions.chooseStopsForTimes")}
          </p>
          <Link className="wm-btn wm-btn-primary" to={selectionUrl}>
            {t("nearbyDirections.directions.chooseStops")}
          </Link>
        </div>
      );
    }
    const tripBackTo =
      showTrip && searchParams.get("source") === "arrivals"
        ? `/nearby/directions/arrivals?${selectionQuery}`
        : selectionUrl;
    const departureId = searchParams.get("departure");
    if (showTrip && !departureId) {
      return (
        <div className="transit-directions">
          <TopNavBar
            id={t("nearbyDirections.shared.tripDetails")}
            backTo={tripBackTo}
          />
          <p role="alert">{t("nearbyDirections.directions.chooseDeparture")}</p>
          <Link className="wm-btn wm-btn-primary" to={tripBackTo}>
            {t("nearbyDirections.directions.chooseTrip")}
          </Link>
        </div>
      );
    }
    return (
      <>
        {mapError && (
          <div>
            <p role="alert">{t("nearbyDirections.directions.mapErrorTimes")}</p>
            <Button
              variant="secondary"
              onClick={() => setMapRetry((value) => value + 1)}
            >
              {t("nearbyDirections.shared.retryMap")}
            </Button>
          </div>
        )}
        <NearbyTripTimes
          routeId={routeId}
          direction={direction}
          origin={origin}
          destination={destination}
          routeName={state.name}
          routeMode={state.mode}
          directionName={state.directionName}
          backTo={tripBackTo}
          selectedTrip={
            showTrip && departureId
              ? {
                  departureId,
                  tripId: searchParams.get("trip") || undefined,
                }
              : undefined
          }
        />
      </>
    );
  }

  return (
    <div
      className={`scrollarea transit-directions${choosingDestination ? " transit-directions-picking" : ""}`}
    >
      <TopNavBar
        id={state.name}
        idIsData
        subtitle={
          destination ? (
            <Trans
              i18nKey="nearbyDirections.shared.toStop"
              values={{ stop: destination.desc }}
              components={{ data: <span translate="no" /> }}
            />
          ) : (
            <UserText>{state.directionName}</UserText>
          )
        }
        backTo={backTo}
        truncateTitle
      />
      {mapError && (
        <div className="transit-directions-map-error">
          <p role="alert">{t("nearbyDirections.directions.mapErrorStops")}</p>
          <Button
            variant="secondary"
            onClick={() => setMapRetry((value) => value + 1)}
          >
            {t("nearbyDirections.shared.retryMap")}
          </Button>
        </div>
      )}
      <div className="transit-boarding-stop">
        {origin ? (
          <dl className="transit-trip-stops">
            <div>
              <dt>{t("nearbyDirections.shared.boardAt")}</dt>
              <dd>
                <NearbyStopWithId name={origin.desc} id={from} />
              </dd>
            </div>
          </dl>
        ) : (
          <p role="alert">{t("nearbyDirections.directions.noBoardingStop")}</p>
        )}
        <Link to={backTo}>
          {t("nearbyDirections.directions.changeBoardingStop")}
        </Link>
      </div>
      <FieldGroup
        className="transit-destination-field"
        label={t("nearbyDirections.shared.getOffAt")}
        htmlFor="trip-destination"
        hint={t("nearbyDirections.directions.destinationHint")}
      >
        <NearbyDestinationPicker
          stops={remainingStops}
          destination={destination}
          routeId={routeId}
          open={choosingDestination}
          onOpenChange={setChoosingDestination}
          onStopHighlightChanged={onStopHighlightChanged}
          onSelect={changeDestination}
        />
      </FieldGroup>
      {origin && !remainingStops.length && (
        <p role="status">{t("nearbyDirections.directions.lastStop")}</p>
      )}
      {searchParams.has("to") && !destination && remainingStops.length > 0 && (
        <p role="alert">
          {t("nearbyDirections.directions.destinationAfterBoarding")}
        </p>
      )}
      {destination && (
        <>
          <p role="status">
            <Trans
              t={t}
              i18nKey="nearbyDirections.directions.stopsTo"
              count={destinationIndex - originIndex}
              values={{ name: destination.desc }}
              components={{ name: <strong translate="no" /> }}
            />
          </p>
          <NearbyTripTimes
            inline
            routeId={routeId}
            direction={direction}
            origin={origin}
            destination={destination}
            routeName={state.name}
            routeMode={state.mode}
            directionName={state.directionName}
            backTo={selectionUrl}
          />
          <Link
            className="wm-btn wm-btn-primary"
            to={`/nearby/directions/arrivals?${selectionQuery}`}
          >
            {t("nearbyDirections.directions.viewArrivals")}
          </Link>
        </>
      )}
    </div>
  );
}
