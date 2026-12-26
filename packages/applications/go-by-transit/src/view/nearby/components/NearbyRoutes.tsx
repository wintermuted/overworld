import {
  Button,
  Card,
  CardHeader,
  ListGroup,
  ListItem,
} from "@wintermuted/ui-react";
import { UserText } from "@overworld/ui";
import { MultiSelect } from "@overworld/ui/select";
import { Dictionary } from "lodash";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Direction, TrimetRoute } from "../../../api/trimet/interfaces/types";
import RouteIndicator from "../../../component/route/RouteIndicator";
import NearbyRouteControlPopover from "./NearbyRouteControlPopover";
import NearbySubNav from "./common/NearbySubNav";
import RouteFilterOptionLabel from "./common/RouteFilterOptionLabel";
import "./NearbyRoutes.scss";

/** One direction of a route in the nearby routes list. */
interface RouteDirection {
  /** The route and direction, as `"{routeId}-{dir}"`. */
  key: string;
  /** The route number. */
  routeId: number;
  /** The direction of travel. */
  direction: Direction;
}

/** A nearby route and its directions. */
interface RouteGroup {
  /** The route number. */
  routeId: number;
  /** The route's description, such as `"14-Hawthorne"`. */
  description: string;
  /** The route's directions, sorted by description. */
  directions: RouteDirection[];
}

/** An option in the route and direction filter. */
interface FilterOption {
  /** The option's text, for typing to filter and for screen readers. */
  label: string;
  /** The filter value, as `"route:{routeId}"` or `"direction:{key}"`. */
  value: string;
  /** The route number, shown with `name`. */
  route: number;
  /** The route's or direction's name. */
  name: string;
}

/**
 * Returns the nearby routes as one group per route, sorted by route number,
 * with each direction listed once.
 */
function getRouteGroups(routes: Dictionary<TrimetRoute[]>): RouteGroup[] {
  return Object.values(routes || {})
    .filter((group) => group?.length > 0)
    .map((group) => {
      const routeId = group[0].route;
      const directions = new Map<string, RouteDirection>();

      group.forEach((route) =>
        (route.dir || []).forEach((direction) => {
          const key = `${route.route}-${direction.dir}`;
          if (!directions.has(key)) {
            directions.set(key, {
              direction,
              key,
              routeId: route.route,
            });
          }
        }),
      );

      return {
        description: group[0].desc,
        directions: Array.from(directions.values()).sort(
          (a, b) =>
            a.direction.desc.localeCompare(b.direction.desc) ||
            a.direction.dir - b.direction.dir,
        ),
        routeId,
      };
    })
    .sort((a, b) => a.routeId - b.routeId);
}

/**
 * Returns the route groups that match the selected filters, with the
 * directions to show in each.
 *
 * @param groups - The route groups to filter.
 * @param selectedValues - The selected filters, as `"route:{routeId}"` to
 *   show every direction of a route or `"direction:{key}"` to show one
 *   direction.
 * @returns The groups with at least one visible direction. Every direction is
 *   visible when no filters are selected.
 */
export function filterRouteGroups(
  groups: RouteGroup[],
  selectedValues: string[],
): Array<RouteGroup & { visibleDirections: RouteDirection[] }> {
  const selectedRoutes = new Set(
    selectedValues
      .filter((value) => value.startsWith("route:"))
      .map((value) => value.slice("route:".length)),
  );
  const selectedDirections = new Set(
    selectedValues
      .filter((value) => value.startsWith("direction:"))
      .map((value) => value.slice("direction:".length)),
  );

  return groups
    .map((group) => {
      const routeSelected = selectedRoutes.has(String(group.routeId));
      const visibleDirections =
        selectedValues.length === 0 || routeSelected
          ? group.directions
          : group.directions.filter((direction) =>
              selectedDirections.has(direction.key),
            );
      return { ...group, visibleDirections };
    })
    .filter((group) => group.visibleDirections.length > 0);
}

/** Props for {@link NearbyRoutes}. */
export interface NearbyRoutesProps {
  /**
   * The routes that serve the nearby stops, grouped by route. `undefined`
   * while they are loading.
   */
  nearbyRoutes: Dictionary<TrimetRoute[]>;
  /** The search radius. Not used by this component. */
  radiusSize: number;
  /** Called when the search radius changes. Not used by this component. */
  handleRadiusSelectionChange: (e: any) => void;
  /** The number of nearby routes, shown in the sub-navigation. */
  routeCount: number;
  /** The number of nearby stops, shown in the sub-navigation. */
  stopCount: number;
}

/**
 * Shows the routes near the user, grouped by route, with links to each
 * direction's arrivals and a filter by route or direction.
 */
export default function NearbyRoutes({
  nearbyRoutes,
  radiusSize,
  handleRadiusSelectionChange,
  routeCount,
  stopCount,
}: NearbyRoutesProps) {
  const { t } = useTranslation();
  const [selectedValues, setSelectedValues] = useState<string[]>([]);
  const isLoading = nearbyRoutes == null;
  const routeGroups = useMemo(
    () => getRouteGroups(nearbyRoutes),
    [nearbyRoutes],
  );

  const routeOptions: FilterOption[] = routeGroups.map((group) => ({
    label: t("nearbyStops.routes.option", {
      id: group.routeId,
      name: group.description,
    }),
    value: `route:${group.routeId}`,
    route: group.routeId,
    name: group.description,
  }));
  const directionOptions: FilterOption[] = routeGroups.flatMap((group) =>
    group.directions.map((direction) => ({
      label: t("nearbyStops.routes.option", {
        id: group.routeId,
        name: direction.direction.desc,
      }),
      value: `direction:${direction.key}`,
      route: group.routeId,
      name: direction.direction.desc,
    })),
  );
  const filterOptions = [
    { label: t("nearbyStops.routes.routesGroup"), options: routeOptions },
    {
      label: t("nearbyStops.routes.directionsGroup"),
      options: directionOptions,
    },
  ];
  const availableValues = new Set(
    filterOptions.flatMap((group) =>
      group.options.map((option) => option.value),
    ),
  );
  const activeValues = selectedValues.filter((value) =>
    availableValues.has(value),
  );
  const filteredGroups = filterRouteGroups(routeGroups, activeValues);

  function handleFilterChange(selected: readonly FilterOption[]) {
    setSelectedValues(selected.map((option) => option.value));
  }

  function handleClearFilters() {
    setSelectedValues([]);
  }

  return (
    <div id="nearby-view-routes" className="scrollarea">
      <NearbySubNav routeCount={routeCount} stopCount={stopCount} />
      <br />
      <div className="transit-route-controls">
        <NearbyRouteControlPopover
          icon="filter"
          activeCount={activeValues.length}
          buttonLabel={
            activeValues.length > 0
              ? t("nearbyStops.routes.filterActive", {
                  active: activeValues.length,
                })
              : t("nearbyStops.routes.filter")
          }
          disabled={isLoading || routeGroups.length === 0}
          label={t("nearbyStops.routes.filters")}
        >
          <label
            className="transit-route-filter-label"
            htmlFor="nearby-routes-filter"
          >
            {t("nearbyStops.routes.filterLabel")}
          </label>
          <MultiSelect<FilterOption>
            id="nearby-routes-filter"
            aria-label={t("nearbyStops.routes.filterLabel")}
            className="transit-route-filter"
            options={filterOptions}
            value={filterOptions
              .flatMap((group) => group.options)
              .filter((option) => activeValues.includes(option.value))}
            onChange={handleFilterChange}
            formatOptionLabel={({ route, name }) => (
              <RouteFilterOptionLabel route={route} name={name} />
            )}
            placeholder={t("nearbyStops.routes.filterPlaceholder")}
            isDisabled={isLoading || routeGroups.length === 0}
          />
          {activeValues.length > 0 && (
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
      </div>
      {isLoading ? (
        <p role="status">{t("nearbyStops.routes.loading")}</p>
      ) : routeGroups.length === 0 ? (
        <p role="status" className="transit-route-list-message">
          {t("nearbyStops.routes.empty")}
        </p>
      ) : filteredGroups.length === 0 ? (
        <p role="status" className="transit-route-list-message">
          {t("nearbyStops.routes.noMatches")}
        </p>
      ) : (
        <div className="transit-route-groups">
          {filteredGroups.map((group) => (
            <Card key={group.routeId}>
              <CardHeader
                as="h2"
                className="transit-route-card-header transit-h5-style"
              >
                <Link to={`/lines/${group.routeId}`}>
                  <RouteIndicator routeId={group.routeId} linked={false} />
                  <UserText>{group.description}</UserText>
                </Link>
              </CardHeader>
              <ListGroup>
                {group.visibleDirections.map(({ key, routeId, direction }) => (
                  <ListItem key={key}>
                    <Link
                      className="transit-route-direction-link"
                      to={`/nearby/simple-routes/${routeId}?direction=${direction.dir}`}
                    >
                      <RouteIndicator routeId={routeId} linked={false} />
                      <UserText>{direction.desc}</UserText>
                      <span className="transit-route-direction-action">
                        {t("nearbyStops.routes.viewArrivals")}
                      </span>
                    </Link>
                  </ListItem>
                ))}
              </ListGroup>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
