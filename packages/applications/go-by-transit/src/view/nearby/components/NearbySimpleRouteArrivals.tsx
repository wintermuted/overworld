import { Button, FieldGroup, Select } from "@wintermuted/ui-react";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import FontAwesome from "react-fontawesome";
import { useTranslation } from "react-i18next";
import { isolate } from "@overworld/i18n";
import type { RouteBookmark } from "@overworld/bookmarks";
import { getArrivals } from "../../../api/trimet/arrivals";
import { Arrival } from "../../../api/trimet/interfaces/arrivals";
import {
  RouteDirectionStop,
  TrimetRoute,
} from "../../../api/trimet/interfaces/routes";
import { getRouteByIdAndDirection } from "../../../api/trimet/routeConfig";
import { DirectionsSelection } from "../util/mapbox/directionsSelection";
import WalkingAccess from "./WalkingAccess";
import { Feature, LineString } from "geojson";
import { DeparturesCard } from "./common/DeparturesCard";

import RouteStopInfo from "./common/RouteStopInfo";
import { StopsOnRoute } from "./common/StopsOnRoute";
import { TopNavBar } from "./common/TopNavBar";
import NearbyRouteInfo from "./NearbyRouteInfo";
import "./NearbyRoutes.scss";

/**
 * The loading state of the selected route direction's stops.
 *
 * - `loading`: the stops are loading.
 * - `error`: the stops could not be loaded.
 * - `ready`: the stops loaded, in route order, with the direction's name and
 *   the route's number, name and type for its bookmark.
 *
 * `key` is the route and direction the state belongs to.
 */
type RouteState =
  | { status: "loading"; key: string }
  | { status: "error"; key: string }
  | {
      status: "ready";
      key: string;
      route: RouteBookmark;
      directionName: string;
      stops: RouteDirectionStop[];
    };

/**
 * The loading state of the departures from the selected stop.
 *
 * - `loading`: the departures are loading for the first time.
 * - `error`: the departures could not be loaded.
 * - `ready`: the departures loaded. `refreshing` and `refreshError` describe
 *   the latest background refresh.
 *
 * `key` is the route, direction and stop the state belongs to.
 */
type ArrivalsState =
  | { status: "loading"; key: string }
  | { status: "error"; key: string }
  | {
      status: "ready";
      key: string;
      arrivals: Arrival[];
      refreshing: boolean;
      refreshError: boolean;
    };

/**
 * Shows the departures for one route direction from a stop the user picks,
 * and the stops after it. The route, direction and stop come from the URL.
 * Departures refresh every 30 seconds.
 *
 * Props:
 * - `onSelectionChanged`: called when the selected route, direction or stop
 *   changes, to draw it on the map. Its second argument is called if the
 *   route line can't be drawn, and it may return a cleanup function.
 * - `currentLocation`: the user's location, as `[longitude, latitude]`, for
 *   walking directions.
 * - `walkingEnabled`: whether walking estimates are on. Defaults to `false`.
 * - `onWalkingRouteChanged`: called with the walking route to the stop, to
 *   draw it on the map. When left out, walking access is hidden.
 * - `onRouteInfoChanged`: called to draw the route on the map when the route
 *   details panel is open.
 * - `onRouteInfoStopHighlighted`: called with the stop ID to highlight on the
 *   map from the route details panel, or `undefined` to clear it.
 */
export default function NearbySimpleRouteArrivals({
  onSelectionChanged,
  currentLocation,
  walkingEnabled = false,
  onWalkingRouteChanged,
  onRouteInfoChanged,
  onRouteInfoStopHighlighted,
}: {
  onSelectionChanged: (
    selection: DirectionsSelection,
    onError: () => void,
  ) => void | (() => void);
  currentLocation?: number[];
  walkingEnabled?: boolean;
  onWalkingRouteChanged?: (feature: Feature<LineString>) => void | (() => void);
  onRouteInfoChanged?: (route: TrimetRoute, onError: () => void) => () => void;
  onRouteInfoStopHighlighted?: (stopId?: number) => void;
}) {
  const { t } = useTranslation();
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const infoButton = useRef<HTMLAnchorElement>(null);
  const stop = searchParams.get("stop");
  const direction = searchParams.get("direction");
  const validRoute =
    /^\d+$/.test(id || "") &&
    Number(id) > 0 &&
    (direction === "0" || direction === "1");
  const routeInfoValues = searchParams.getAll("route");
  const routeInfoOpen =
    validRoute && routeInfoValues.length === 1 && routeInfoValues[0] === id;
  const routeKey = `${id}-${direction}`;
  const arrivalsKey = `${routeKey}-${stop}`;
  const [route, setRoute] = useState<RouteState>({
    status: "loading",
    key: routeKey,
  });
  const [arrivals, setArrivals] = useState<ArrivalsState>({
    status: "loading",
    key: arrivalsKey,
  });
  const [routeRetry, setRouteRetry] = useState(0);
  const [arrivalsRetry, setArrivalsRetry] = useState(0);
  const [mapRetry, setMapRetry] = useState(0);
  const [mapError, setMapError] = useState(false);
  const [selection, setSelection] = useState<{ key: string; id: string }>();
  const showWalkingRoute = useCallback(
    (feature: Feature<LineString>) => {
      if (!routeInfoOpen && onWalkingRouteChanged)
        return onWalkingRouteChanged(feature);
    },
    [routeInfoOpen, onWalkingRouteChanged],
  );

  useEffect(() => {
    if (!validRoute) return;
    let cancelled = false;
    setRoute({ status: "loading", key: routeKey });
    getRouteByIdAndDirection(Number(id), Number(direction))
      .then((data) => {
        const selectedRoute = data?.route?.find(
          (item) => item.route === Number(id),
        );
        const selectedDirection = selectedRoute?.dir?.find(
          (item) => item.dir === Number(direction),
        );
        if (!selectedRoute || !selectedDirection?.stop?.length)
          throw new Error("No stops for this route and direction");
        if (!cancelled)
          setRoute({
            status: "ready",
            key: routeKey,
            route: {
              route: selectedRoute.route,
              desc: selectedRoute.desc,
              type: selectedRoute.type,
            },
            directionName: selectedDirection.desc,
            stops: [...selectedDirection.stop].sort((a, b) => a.seq - b.seq),
          });
      })
      .catch(() => {
        if (!cancelled) setRoute({ status: "error", key: routeKey });
      });
    return () => {
      cancelled = true;
    };
  }, [id, direction, validRoute, routeKey, routeRetry]);

  const readyRoute =
    route.key === routeKey && route.status === "ready" ? route : null;
  const stopIndex =
    readyRoute?.stops.findIndex((item) => String(item.locid) === stop) ?? -1;
  const origin = readyRoute?.stops[stopIndex];

  useEffect(() => {
    if (!origin) return;
    let cancelled = false;
    let pending = false;
    async function load() {
      if (pending) return;
      pending = true;
      setArrivals((previous) =>
        previous.key === arrivalsKey && previous.status === "ready"
          ? { ...previous, refreshing: true, refreshError: false }
          : { status: "loading", key: arrivalsKey },
      );
      try {
        const data = await getArrivals(String(origin.locid), 60);
        if (
          !data ||
          "errorMessage" in data ||
          !Array.isArray(data.location) ||
          (data.arrival != null && !Array.isArray(data.arrival))
        ) {
          throw new Error("Invalid arrivals response");
        }
        if (!cancelled)
          setArrivals({
            status: "ready",
            key: arrivalsKey,
            arrivals: (data.arrival ?? []).filter(
              (item) =>
                item.route === Number(id) &&
                item.dir === Number(direction) &&
                item.locid === origin.locid,
            ),
            refreshing: false,
            refreshError: false,
          });
      } catch {
        if (!cancelled)
          setArrivals((previous) =>
            previous.key === arrivalsKey && previous.status === "ready"
              ? { ...previous, refreshing: false, refreshError: true }
              : { status: "error", key: arrivalsKey },
          );
      } finally {
        pending = false;
      }
    }
    load();
    const timer = window.setInterval(load, 30000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [origin, id, direction, arrivalsKey, arrivalsRetry]);

  const readyArrivals =
    arrivals.key === arrivalsKey && arrivals.status === "ready"
      ? arrivals.arrivals
      : [];
  const selectedArrival =
    (selection?.key === arrivalsKey &&
      readyArrivals.find((item) => item.id === selection.id)) ||
    readyArrivals[0];
  useEffect(() => {
    if (arrivals.key === arrivalsKey && arrivals.status === "ready") {
      setSelection(
        selectedArrival
          ? { key: arrivalsKey, id: selectedArrival.id }
          : undefined,
      );
    }
  }, [arrivalsKey, arrivals, selectedArrival?.id]);

  useEffect(() => {
    setMapError(false);
    if (origin && validRoute && !routeInfoOpen) {
      return onSelectionChanged(
        { routeId: Number(id), direction: Number(direction), origin },
        () => setMapError(true),
      );
    }
  }, [
    origin,
    id,
    direction,
    validRoute,
    routeInfoOpen,
    onSelectionChanged,
    mapRetry,
  ]);

  if (!validRoute) {
    return (
      <>
        <TopNavBar id={t("nearbyStops.simpleRouteArrivals.route")} />
        <p role="alert">{t("nearbyStops.simpleRouteArrivals.invalid")}</p>
      </>
    );
  }
  if (route.key !== routeKey || route.status === "loading") {
    return (
      <>
        <TopNavBar id={id} idIsData />
        <p role="status">{t("nearbyStops.simpleRouteArrivals.loadingStops")}</p>
      </>
    );
  }
  if (route.status === "error") {
    return (
      <>
        <TopNavBar id={id} idIsData />
        <p role="alert">{t("nearbyStops.simpleRouteArrivals.stopsFailed")}</p>
        <Button onClick={() => setRouteRetry((value) => value + 1)}>
          {t("nearbyStops.simpleRouteArrivals.tryAgain")}
        </Button>
      </>
    );
  }

  function changeStop(value: string) {
    const next = new URLSearchParams(searchParams);
    next.set("stop", value);
    setSearchParams(next);
  }

  function routeInfoSearch(open: boolean) {
    const next = new URLSearchParams(searchParams);
    if (open) next.set("route", id);
    else next.delete("route");
    const query = next.toString();
    return query ? `?${query}` : "";
  }

  function closeRouteInfo() {
    navigate(
      {
        pathname: location.pathname,
        search: routeInfoSearch(false),
        hash: location.hash,
      },
      { replace: true },
    );
    requestAnimationFrame(() => infoButton.current?.focus());
  }

  const stopLocation = origin && { ...origin, id: origin.locid };
  const stopCounts = new Map<number, number>();
  route.stops.forEach((item) =>
    stopCounts.set(item.locid, (stopCounts.get(item.locid) ?? 0) + 1),
  );
  const repeatedStopIds = Array.from(stopCounts)
    .filter(([, count]) => count > 1)
    .map(([locid]) => locid);
  return (
    <>
      {routeInfoOpen && (
        <NearbyRouteInfo
          routeId={Number(id)}
          onClose={closeRouteInfo}
          onMapChanged={onRouteInfoChanged}
          onStopHighlightChanged={onRouteInfoStopHighlighted}
        />
      )}
      <div
        className="scrollarea transit-route-stop-content"
        hidden={routeInfoOpen}
      >
        <TopNavBar
          id={id}
          idIsData
          shortSign={route.directionName.replace(/^To\s+/i, "")}
          truncateTitle
          action={
            <Link
              ref={infoButton}
              className="transit-detail-info"
              to={{
                pathname: location.pathname,
                search: routeInfoSearch(true),
                hash: location.hash,
              }}
              aria-label={t("nearbyStops.routes.viewDetails", { id })}
              title={t("nearbyStops.routes.details", {
                id: isolate(id ?? ""),
              })}
            >
              <FontAwesome name="info-circle" aria-hidden="true" />
            </Link>
          }
        />
        {mapError && (
          <div>
            <p role="alert">{t("nearbyStops.simpleRouteArrivals.mapFailed")}</p>
            <Button onClick={() => setMapRetry((value) => value + 1)}>
              {t("nearbyStops.simpleRouteArrivals.retryMap")}
            </Button>
          </div>
        )}
        <br />
        <FieldGroup
          label={t("nearbyStops.simpleRouteArrivals.from")}
          htmlFor="route-origin"
        >
          <Select
            id="route-origin"
            value={origin ? String(origin.locid) : ""}
            onChange={(event) => changeStop(event.target.value)}
          >
            <option value="" disabled>
              {t("nearbyStops.simpleRouteArrivals.chooseStop")}
            </option>
            {route.stops.map((item) => (
              <option
                key={`${item.locid}-${item.seq}`}
                value={item.locid}
                translate="no"
              >
                {t("nearbyStops.simpleRouteArrivals.stopOption", {
                  name: isolate(item.desc),
                  id: item.locid,
                })}
              </option>
            ))}
          </Select>
        </FieldGroup>
        {!origin ? (
          <p role="alert">
            {t("nearbyStops.simpleRouteArrivals.chooseStopPrompt")}
          </p>
        ) : (
          <>
            <RouteStopInfo
              shortSign={route.directionName}
              stopLocation={stopLocation}
              route={route.route}
              direction={Number(direction)}
              showFromLabel={false}
            />
            {onWalkingRouteChanged && (
              <WalkingAccess
                currentLocation={currentLocation}
                stop={origin}
                enabled={walkingEnabled}
                onRouteChanged={showWalkingRoute}
              />
            )}
            <br />
            {arrivals.key !== arrivalsKey || arrivals.status === "loading" ? (
              <div>
                <p role="status">
                  {t("nearbyStops.simpleRouteArrivals.loadingDepartures")}
                </p>
                <Button onClick={() => setArrivalsRetry((value) => value + 1)}>
                  {t("nearbyStops.simpleRouteArrivals.retryDepartures")}
                </Button>
              </div>
            ) : arrivals.status === "error" ? (
              <div>
                <p role="alert">
                  {t("nearbyStops.simpleRouteArrivals.departuresFailed")}
                </p>
                <Button onClick={() => setArrivalsRetry((value) => value + 1)}>
                  {t("nearbyStops.simpleRouteArrivals.tryAgain")}
                </Button>
              </div>
            ) : (
              <>
                {arrivals.refreshError && (
                  <div>
                    <p role="alert">
                      {t("nearbyStops.simpleRouteArrivals.refreshFailed")}
                    </p>
                    <Button
                      onClick={() => setArrivalsRetry((value) => value + 1)}
                    >
                      {t("nearbyStops.simpleRouteArrivals.tryAgain")}
                    </Button>
                  </div>
                )}
                {arrivals.refreshing && (
                  <div>
                    <p role="status">
                      {t("nearbyStops.simpleRouteArrivals.refreshing")}
                    </p>
                    <Button
                      onClick={() => setArrivalsRetry((value) => value + 1)}
                    >
                      {t("nearbyStops.simpleRouteArrivals.retryDepartures")}
                    </Button>
                  </div>
                )}
                {arrivals.arrivals.length ? (
                  <DeparturesCard
                    filteredArrivals={arrivals.arrivals}
                    selectedArrival={selectedArrival}
                    onSelect={(arrival) =>
                      setSelection({ key: arrivalsKey, id: arrival.id })
                    }
                  />
                ) : (
                  <p role="status">
                    {t("nearbyStops.simpleRouteArrivals.noDepartures")}
                  </p>
                )}
              </>
            )}
            <br />
            <StopsOnRoute
              remainingStopsOnRoute={route.stops.slice(stopIndex + 1)}
              selectedArrival={selectedArrival}
              repeatedStopIds={repeatedStopIds}
            />
          </>
        )}
      </div>
    </>
  );
}
