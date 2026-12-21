import type {
  RouteDataResultSet,
  RouteDirectionStop,
  TrimetRoute,
} from "./interfaces/routes";

const STOP_MODES = ["Bus", "Rail", "Streetcar", "Aerial tram"] as const;
/** A kind of transit service at a stop. {@link buildStopCatalog} sorts modes in this order. */
export type StopMode = (typeof STOP_MODES)[number];

/** A route that serves a stop in the {@link StopCatalog}. */
interface StopCatalogRoute {
  /** The TriMet route number. */
  id: number;
  /** The route's display name, or `Route <id>` when TriMet gives none. */
  label: string;
  /** The route's display color. `undefined` when no color is known for the route. */
  color?: string;
}

/** A unique stop in the {@link StopCatalog}, merged from every route direction serving it. */
export interface StopCatalogStop extends RouteDirectionStop {
  /** Other names TriMet uses for this stop on some routes, excluding `desc`. */
  aliases: string[];
  /** The modes that serve the stop, in {@link StopMode} order. May be empty or left out. */
  modes?: StopMode[];
  /** The routes that serve the stop, sorted by route number. May be left out. */
  routes?: StopCatalogRoute[];
}

/** Every stop in the TriMet network, with counts that show how complete the source data was. */
export interface StopCatalog {
  /** The unique stops, sorted by name (case-insensitive) and then by stop ID. */
  stops: StopCatalogStop[];
  /** The number of routes in the source data, including incomplete ones. */
  routeCount: number;
  /** The number of route directions in the source data, including incomplete ones. */
  directionCount: number;
  /** The number of valid stop entries across all directions, before duplicates were merged. */
  stopReferenceCount: number;
  /** The number of routes that were missing or had no direction list. */
  incompleteRouteCount: number;
  /** The number of directions that were missing or had no stop list. */
  incompleteDirectionCount: number;
  /** The sorted names of routes with missing directions or stops, as `Description (number)`. */
  incompleteRouteNames: string[];
  /** The number of stop entries skipped for a missing ID, name or coordinates. */
  invalidStopCount: number;
}

/** Returns a route's label for error reporting, as `Description (number)`. */
function routeName(route: TrimetRoute): string {
  return `${route.desc || "Unknown route"} (${route.route})`;
}

/**
 * Returns the mode of service a TriMet route provides.
 *
 * Route `208` is the Portland Aerial Tram, and rail routes named "Portland Streetcar" count as
 * streetcar.
 *
 * @returns The mode, or `undefined` for an unrecognized route type.
 */
export function stopMode(
  route: Pick<TrimetRoute, "type" | "route" | "desc">,
): StopMode | undefined {
  if (route.type === "B" || route.type === "bus") return "Bus";
  if (route.type === "S") return "Streetcar";
  if (route.type === "R") {
    if (route.route === 208) return "Aerial tram";
    if (/^Portland Streetcar\b/i.test(route.desc)) return "Streetcar";
    return "Rail";
  }
}

/**
 * Builds a catalog of unique stops from TriMet route configuration data.
 *
 * Stops that appear on several routes or directions are merged by stop ID, collecting their modes,
 * routes and alternative names. Invalid stops and incomplete routes are skipped and counted.
 *
 * @param data - The route configuration result set, including directions and stops.
 * @param routeColor - Returns the display color for a route. When left out, routes have no color.
 * @returns The catalog of stops and counts of skipped data.
 * @throws `Error` if `data` is missing, reports an error, or contains no routes.
 */
export function buildStopCatalog(
  data: RouteDataResultSet,
  routeColor?: (
    route: TrimetRoute,
    mode: StopMode | undefined,
  ) => string | undefined,
): StopCatalog {
  if (!data || data.errorMessage) {
    throw new Error(data?.errorMessage || "TriMet returned no route data");
  }
  if (!Array.isArray(data.route) || data.route.length === 0) {
    throw new Error("TriMet returned no route configuration");
  }

  const stopsById = new Map<
    number,
    StopCatalogStop & {
      modes: StopMode[];
      routesById: Map<number, StopCatalogRoute>;
    }
  >();
  const incompleteRoutes = new Set<string>();
  let directionCount = 0;
  let stopReferenceCount = 0;
  let incompleteRouteCount = 0;
  let incompleteDirectionCount = 0;
  let invalidStopCount = 0;

  data.route.forEach((route) => {
    const mode = route ? stopMode(route) : undefined;
    const color = route ? routeColor?.(route, mode) : undefined;
    if (!route || !Array.isArray(route.dir)) {
      incompleteRouteCount += 1;
      if (route) {
        incompleteRoutes.add(routeName(route));
      }
      return;
    }

    const service =
      Number.isSafeInteger(route.route) && route.route > 0
        ? {
            id: route.route,
            label: route.desc?.trim() || `Route ${route.route}`,
            color,
          }
        : undefined;
    route.dir.forEach((direction) => {
      directionCount += 1;
      if (!direction || !Array.isArray(direction.stop)) {
        incompleteDirectionCount += 1;
        incompleteRoutes.add(routeName(route));
        return;
      }

      direction.stop.forEach((stop) => {
        if (
          !stop ||
          !Number.isSafeInteger(stop.locid) ||
          stop.locid <= 0 ||
          typeof stop.desc !== "string" ||
          !stop.desc.trim() ||
          !Number.isFinite(stop.lat) ||
          !Number.isFinite(stop.lng)
        ) {
          invalidStopCount += 1;
          return;
        }

        stopReferenceCount += 1;
        const existing = stopsById.get(stop.locid);
        if (existing) {
          if (mode && !existing.modes.includes(mode)) existing.modes.push(mode);
          if (service) existing.routesById.set(service.id, service);
          if (
            stop.desc !== existing.desc &&
            !existing.aliases.includes(stop.desc)
          ) {
            existing.aliases.push(stop.desc);
          }
          return;
        }

        stopsById.set(stop.locid, {
          ...stop,
          aliases: [],
          modes: mode ? [mode] : [],
          routesById: new Map(service ? [[service.id, service]] : []),
        });
      });
    });
  });

  const stops = Array.from(
    stopsById.values(),
    ({ modes, routesById, ...stop }) => ({
      ...stop,
      modes: modes.sort(
        (a, b) => STOP_MODES.indexOf(a) - STOP_MODES.indexOf(b),
      ),
      routes: Array.from(routesById.values()).sort((a, b) => a.id - b.id),
    }),
  ).sort(
    (a, b) =>
      a.desc.toLowerCase().localeCompare(b.desc.toLowerCase()) ||
      a.locid - b.locid,
  );

  return {
    stops,
    routeCount: data.route.length,
    directionCount,
    stopReferenceCount,
    incompleteRouteCount,
    incompleteDirectionCount,
    incompleteRouteNames: Array.from(incompleteRoutes).sort(),
    invalidStopCount,
  };
}

/**
 * Returns the stops whose ID, name or aliases contain a search string, ignoring case.
 *
 * Pass `{ includeRouteNames: true }` as the third argument to also match route names; this is
 * skipped for all-digit searches so stop IDs don't match route names. Defaults to `false`.
 *
 * @param stops - The stops to search, such as {@link StopCatalog.stops}.
 * @param search - The text to look for. Leading and trailing whitespace is ignored.
 * @returns The matching stops in their original order, or an empty array for a blank search.
 */
export function searchStopCatalog(
  stops: StopCatalogStop[],
  search: string,
  { includeRouteNames = false } = {},
): StopCatalogStop[] {
  const query = search.trim().toLowerCase();
  if (!query) {
    return [];
  }

  const searchRoutes = includeRouteNames && !/^\d+$/.test(query);
  return stops.filter(
    (stop) =>
      stop.locid.toString().includes(query) ||
      stop.desc.toLowerCase().includes(query) ||
      stop.aliases.some((alias) => alias.toLowerCase().includes(query)) ||
      (searchRoutes &&
        stop.routes?.some(({ label }) => label.toLowerCase().includes(query))),
  );
}
