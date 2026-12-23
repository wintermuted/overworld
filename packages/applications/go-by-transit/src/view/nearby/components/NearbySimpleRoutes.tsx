import { Button, Select } from "@wintermuted/ui-react";
import { MultiSelect } from "@overworld/ui/select";
import { join, map } from "lodash";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { getArrivals } from "../../../api/trimet/arrivals";
import { walkingErrorText } from "../../../i18n/errorText";
import { ArrivalData } from "../../../api/trimet/interfaces/arrivals";
import { StopData } from "../../../api/trimet/interfaces/types";
import Loading from "../../loading/Loading";
import useStopHighlight from "../util/useStopHighlight";
import useWalkingEstimates from "../util/useWalkingEstimates";
import NearbyRouteControlPopover from "./NearbyRouteControlPopover";
import NearbySubNav from "./common/NearbySubNav";
import RouteFilterOptionLabel from "./common/RouteFilterOptionLabel";
import "./NearbyRoutes.scss";
import SimpleRouteGroups from "./SimpleRouteGroups";
import {
  filterRouteStructures,
  getRouteArrivals,
  getDisplayRoutes,
} from "./nearbyRouteArrivals";
import NearbyRouteInfo from "./NearbyRouteInfo";
import { TrimetRoute as DetailedRoute } from "../../../api/trimet/interfaces/routes";

export { filterRouteStructures, getRouteArrivals } from "./nearbyRouteArrivals";
export type { RouteStructure } from "./nearbyRouteArrivals";

/** Props for {@link NearbySimpleRoutes}. */
interface Props {
  /** The nearby stops. `undefined` while they are loading. */
  nearbyStops: StopData;
  /** The user's location, as `[longitude, latitude]`. */
  currentLocation: number[];
  /** The search radius. Not used by this component. */
  radiusSize: number;
  /**
   * Called each time arrivals start loading for a new set of nearby stops, so
   * the map can show the nearby stops again.
   */
  handleSimpleRoutesOpened: () => void;
  /** Called when the search radius changes. Not used by this component. */
  handleRadiusSelectionChange: (e: any) => void;
  /** The number of nearby routes, shown in the sub-navigation. */
  routeCount: number;
  /** The number of nearby stops, shown in the sub-navigation. */
  stopCount: number;
  /**
   * Called with the stop ID to highlight on the map, or `undefined` to clear
   * the highlight.
   */
  onStopHighlightChanged?: (stopId?: number) => void;
  /**
   * Whether walking estimates are on. When on, distances are walking
   * distances. Defaults to `false`.
   */
  walkingEnabled?: boolean;
  /**
   * Called to draw a route on the map when its details panel is open. Its
   * second argument is called if the route lines can't be drawn, and it
   * returns a function that removes the route from the map.
   */
  onRouteInfoChanged?: (
    route: DetailedRoute,
    onError: () => void,
  ) => () => void;
  /**
   * Called with the stop ID to highlight on the map from the route details
   * panel, or `undefined` to clear the highlight.
   */
  onRouteInfoStopHighlighted?: (stopId?: number) => void;
}

/** An option in the route and direction filter. */
interface FilterOption {
  /** The option's text, for typing to filter and for screen readers. */
  label: string;
  /** The filter value, as `"route:{route}"` or `"direction:{key}"`. */
  value: string;
  /** The route number, shown with `name`. */
  route: number;
  /** The route's or direction's name. */
  name: string;
}

/**
 * Shows the routes near the user with their upcoming arrivals, which the user
 * can filter and sort. Loads arrivals for the nearby stops from TriMet, and
 * opens a route's details panel when the URL has a `route` parameter.
 */
export default function NearbySimpleRoutes({
  nearbyStops,
  currentLocation,
  radiusSize,
  handleRadiusSelectionChange,
  handleSimpleRoutesOpened,
  routeCount,
  stopCount,
  onStopHighlightChanged,
  walkingEnabled = false,
  onRouteInfoChanged,
  onRouteInfoStopHighlighted,
}: Props) {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const routeValues = searchParams.getAll("route");
  const routeValue = routeValues[0];
  const parsedRoute = /^\d+$/.test(routeValue || "") ? Number(routeValue) : NaN;
  const infoRouteId =
    routeValues.length === 1 &&
    Number.isSafeInteger(parsedRoute) &&
    parsedRoute > 0
      ? parsedRoute
      : undefined;
  const invalidRoute = routeValues.length > 0 && infoRouteId === undefined;
  const infoButton = useRef<HTMLAnchorElement>(null);
  const [arrivalData, setArrivalData] = useState<ArrivalData>();
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [selectedFilterValues, setSelectedFilterValues] = useState<string[]>(
    [],
  );
  const [sortBy, setSortBy] = useState<"arrival" | "distance" | "route">(
    "arrival",
  );
  const { clearHighlight, focusStop, hoverStop } = useStopHighlight(
    onStopHighlightChanged,
  );
  const walking = useWalkingEstimates(
    currentLocation,
    nearbyStops?.location ?? [],
    walkingEnabled,
  );

  useEffect(() => {
    clearHighlight();
  }, [nearbyStops, isLoading, selectedFilterValues, sortBy, clearHighlight]);

  function handleDisclosureToggle(
    event: React.SyntheticEvent<HTMLDetailsElement>,
  ) {
    if (!event.currentTarget.open) {
      clearHighlight();
    }
  }

  useEffect(() => {
    let active = true;

    async function fetchData() {
      setIsLoading(true);
      setLoadError(false);
      setArrivalData(undefined);

      if (!nearbyStops) {
        return;
      }

      handleSimpleRoutesOpened();

      if (!nearbyStops.location?.length) {
        setArrivalData({
          arrival: [],
          detour: [],
          location: [],
          queryTime: "",
        });
        setIsLoading(false);
        return;
      }

      const locationIds = join(
        map(nearbyStops.location, (location) => location.locid),
        ",",
      );

      try {
        const arrivals = await getArrivals(locationIds, 90);
        if (active) {
          setArrivalData(arrivals);
          setIsLoading(false);
        }
      } catch {
        if (active) {
          setLoadError(true);
          setIsLoading(false);
        }
      }
    }

    void fetchData();
    return () => {
      active = false;
    };
  }, [nearbyStops, retryCount]);

  const routeStructures = useMemo(
    () =>
      arrivalData
        ? getRouteArrivals(
            arrivalData,
            nearbyStops,
            currentLocation,
            walkingEnabled ? walking.estimates : undefined,
          )
        : [],
    [
      arrivalData,
      nearbyStops,
      currentLocation,
      walkingEnabled,
      walking.estimates,
    ],
  );

  const routeOptions: FilterOption[] = Array.from(
    new Map(
      routeStructures.map((route) => [
        String(route.route.route),
        {
          label: t("nearbyStops.routes.option", {
            id: route.route.route,
            name: route.route.desc,
          }),
          value: `route:${route.route.route}`,
          route: route.route.route,
          name: route.route.desc,
        },
      ]),
    ).values(),
  );
  const directionOptions: FilterOption[] = routeStructures.map((route) => ({
    label: t("nearbyStops.routes.option", {
      id: route.route.route,
      name: route.direction.desc,
    }),
    value: `direction:${route.key}`,
    route: route.route.route,
    name: route.direction.desc,
  }));
  const filterOptions = [
    { label: t("nearbyStops.routes.routesGroup"), options: routeOptions },
    {
      label: t("nearbyStops.routes.directionsGroup"),
      options: directionOptions,
    },
  ];
  const availableFilterValues = new Set(
    filterOptions.flatMap((group) =>
      group.options.map((option) => option.value),
    ),
  );
  const activeFilterValues = selectedFilterValues.filter((value) =>
    availableFilterValues.has(value),
  );
  const filteredRoutes = filterRouteStructures(
    routeStructures,
    activeFilterValues,
  );

  const sortLabels = {
    arrival: t("nearbyStops.routes.sortArrival"),
    distance: walkingEnabled
      ? t("nearbyStops.routes.sortWalking")
      : t("nearbyStops.routes.sortStraightLine"),
    route: t("nearbyStops.routes.sortRoute"),
  };
  const displayRoutes = getDisplayRoutes(
    filteredRoutes,
    sortBy,
    walkingEnabled,
  );

  function handleFilterChange(selected: readonly FilterOption[]) {
    setSelectedFilterValues(selected.map((option) => option.value));
  }

  function handleSortChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const value = event.currentTarget.value;
    if (value === "arrival" || value === "distance" || value === "route") {
      setSortBy(value);
    }
  }

  function handleRetry() {
    setRetryCount((count) => count + 1);
  }

  function handleClearFilters() {
    setSelectedFilterValues([]);
  }

  function closeRouteInfo() {
    const next = new URLSearchParams(searchParams);
    next.delete("route");
    setSearchParams(next, { replace: true });
    requestAnimationFrame(() => infoButton.current?.focus());
  }

  function routeInfoSearch(routeId: number) {
    const next = new URLSearchParams(searchParams);
    next.set("route", String(routeId));
    return `?${next.toString()}`;
  }

  return (
    <>
      {infoRouteId !== undefined && (
        <NearbyRouteInfo
          key={infoRouteId}
          routeId={infoRouteId}
          onMapChanged={onRouteInfoChanged}
          onStopHighlightChanged={onRouteInfoStopHighlighted}
          onClose={closeRouteInfo}
        />
      )}
      {invalidRoute && (
        <section
          className="transit-destination-panel"
          aria-label={t("nearbyStops.routes.detailsLabel")}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              closeRouteInfo();
            }
          }}
        >
          <p role="alert">{t("nearbyStops.routes.invalidRoute")}</p>
          <Button autoFocus variant="secondary" onClick={closeRouteInfo}>
            {t("nearbyStops.routes.close")}
          </Button>
        </section>
      )}
      <div hidden={infoRouteId !== undefined || invalidRoute}>
        <div
          id="nearby-view-routes"
          className="scrollarea transit-explore-routes"
        >
          <NearbySubNav routeCount={routeCount} stopCount={stopCount} />
          {walkingEnabled && walking.status === "loading" && (
            <p role="status">{t("nearbyStops.routes.walkingLoading")}</p>
          )}
          {walkingEnabled && walking.status === "error" && (
            <div role="alert">
              <p>
                {t("nearbyStops.routes.walkingFailed", {
                  reason: walkingErrorText(t, walking.errorCode ?? "unknown"),
                })}
              </p>
              <Button variant="secondary" onClick={walking.refresh}>
                {t("nearbyStops.routes.walkingRetry")}
              </Button>
            </div>
          )}
          {walkingEnabled && walking.status === "ready" && (
            <Button variant="link" onClick={walking.refresh}>
              {t("nearbyStops.routes.walkingRefresh")}
            </Button>
          )}
          {!nearbyStops ? (
            <Loading />
          ) : (
            <>
              <div className="transit-route-controls">
                <NearbyRouteControlPopover
                  icon="filter"
                  activeCount={activeFilterValues.length}
                  buttonLabel={
                    activeFilterValues.length > 0
                      ? t("nearbyStops.routes.filterActive", {
                          active: activeFilterValues.length,
                        })
                      : t("nearbyStops.routes.filter")
                  }
                  disabled={isLoading || routeStructures.length === 0}
                  label={t("nearbyStops.routes.filters")}
                >
                  <label
                    className="transit-route-filter-label"
                    htmlFor="nearby-route-filter"
                  >
                    {t("nearbyStops.routes.filterLabel")}
                  </label>
                  <MultiSelect<FilterOption>
                    id="nearby-route-filter"
                    aria-label={t("nearbyStops.routes.filterLabel")}
                    className="transit-route-filter"
                    options={filterOptions}
                    value={filterOptions
                      .flatMap((group) => group.options)
                      .filter((option) =>
                        activeFilterValues.includes(option.value),
                      )}
                    onChange={handleFilterChange}
                    formatOptionLabel={({ route, name }) => (
                      <RouteFilterOptionLabel route={route} name={name} />
                    )}
                    placeholder={t("nearbyStops.routes.filterPlaceholder")}
                    isDisabled={isLoading || routeStructures.length === 0}
                  />
                  {activeFilterValues.length > 0 && (
                    <Button
                      type="button"
                      variant="link"
                      className="transit-route-filter-clear"
                      onClick={handleClearFilters}
                    >
                      {t("nearbyStops.routes.clearFilters")}
                    </Button>
                  )}
                </NearbyRouteControlPopover>
                <NearbyRouteControlPopover
                  icon="sort-amount-asc"
                  buttonLabel={t("nearbyStops.routes.sort", {
                    sort: sortLabels[sortBy],
                  })}
                  label={t("nearbyStops.routes.sorting")}
                >
                  <div className="transit-route-sort">
                    <label htmlFor="nearby-route-sort">
                      {t("nearbyStops.routes.sortBy")}
                    </label>
                    <Select
                      id="nearby-route-sort"
                      value={sortBy}
                      onChange={handleSortChange}
                    >
                      <option value="arrival">{sortLabels.arrival}</option>
                      <option value="distance">{sortLabels.distance}</option>
                      <option value="route">{sortLabels.route}</option>
                    </Select>
                  </div>
                </NearbyRouteControlPopover>
              </div>
              {isLoading ? (
                <p role="status">{t("nearbyStops.routes.arrivalsLoading")}</p>
              ) : loadError ? (
                <div role="alert" className="transit-route-list-message">
                  <p>{t("nearbyStops.routes.arrivalsFailed")}</p>
                  <Button type="button" variant="link" onClick={handleRetry}>
                    {t("nearbyStops.routes.retry")}
                  </Button>
                </div>
              ) : !nearbyStops.location?.length ? (
                <p role="status" className="transit-route-list-message">
                  {t("nearbyStops.routes.noStops")}
                </p>
              ) : routeStructures.length === 0 ? (
                <p role="status" className="transit-route-list-message">
                  {t("nearbyStops.routes.empty")}
                </p>
              ) : filteredRoutes.length === 0 ? (
                <div className="transit-route-list-message">
                  <p role="status">{t("nearbyStops.routes.noMatches")}</p>
                  <Button
                    type="button"
                    variant="link"
                    onClick={handleClearFilters}
                  >
                    {t("nearbyStops.routes.clearFilters")}
                  </Button>
                </div>
              ) : (
                <SimpleRouteGroups
                  displayRoutes={displayRoutes}
                  currentLocation={currentLocation}
                  walkingEnabled={walkingEnabled}
                  walkingLoading={walking.status === "loading"}
                  focusStop={focusStop}
                  hoverStop={hoverStop}
                  clearHighlight={clearHighlight}
                  handleDisclosureToggle={handleDisclosureToggle}
                  infoButton={infoButton}
                  routeInfoSearch={routeInfoSearch}
                />
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
