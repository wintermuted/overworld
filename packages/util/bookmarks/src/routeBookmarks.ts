import { removeShortcutsForBookmark } from "./bookmarkShortcuts";
import { BookmarkError } from "./errors";

/** The local storage key for the saved route bookmarks. */
export const ROUTE_BOOKMARKS = "ROUTE_BOOKMARKS_V1";
const ROUTE_BOOKMARKS_VERSION = 1;

/** A bookmarked route. */
export interface RouteBookmark {
  /** The route ID, a positive integer. */
  route: number;
  /** The route's description, such as its name. */
  desc: string;
  /** The route's type, as reported by the TriMet API. */
  type: string;
}

/** The saved route bookmarks, by route ID. */
export interface RouteBookmarks {
  /** The bookmark for a route ID. */
  [routeId: number]: RouteBookmark;
}

/** The versioned format the route bookmarks are saved in. */
interface StoredRouteBookmarks {
  /** The format version. Only {@link ROUTE_BOOKMARKS_VERSION} is supported. */
  version: number;
  /** The route bookmarks, by route ID. */
  routes: RouteBookmarks;
}

/** Returns whether a stored value is a valid bookmark for a route ID. */
function isRouteBookmark(value: any, routeId: string): value is RouteBookmark {
  return (
    value !== null &&
    typeof value === "object" &&
    Number.isInteger(value.route) &&
    value.route > 0 &&
    String(value.route) === routeId &&
    typeof value.desc === "string" &&
    typeof value.type === "string"
  );
}

/**
 * Returns the route bookmarks in a value parsed from the JSON that
 * {@link ROUTE_BOOKMARKS} holds, such as one read from a backup.
 *
 * @throws `BookmarkError` (`corrupt`) if the value has an unsupported format
 *   or version, or contains an invalid bookmark.
 */
export function parseRouteBookmarks(value: unknown): RouteBookmarks {
  const stored = value as StoredRouteBookmarks;
  if (
    !stored ||
    stored.version !== ROUTE_BOOKMARKS_VERSION ||
    !stored.routes ||
    typeof stored.routes !== "object" ||
    Array.isArray(stored.routes)
  ) {
    throw new BookmarkError(
      "Stored route bookmarks have an unsupported format.",
      "corrupt",
    );
  }

  return Object.keys(stored.routes).reduce((routes, routeId) => {
    const bookmark = stored.routes[routeId];
    if (!isRouteBookmark(bookmark, routeId)) {
      throw new BookmarkError(
        "Stored route bookmarks contain malformed records.",
        "corrupt",
      );
    }
    routes[routeId] = bookmark;
    return routes;
  }, {} as RouteBookmarks);
}

/**
 * Returns the route bookmarks saved in local storage, or an empty object if
 * there are none.
 *
 * @throws `BookmarkError` (`corrupt`) if the stored value is malformed, has an
 *   unsupported version or contains an invalid bookmark.
 */
function readStoredRouteBookmarks(): RouteBookmarks {
  const contents = localStorage.getItem(ROUTE_BOOKMARKS);
  if (contents === null) {
    return {};
  }

  let stored: unknown;
  try {
    stored = JSON.parse(contents);
  } catch {
    throw new BookmarkError("Stored route bookmarks are malformed.", "corrupt");
  }
  return parseRouteBookmarks(stored);
}

/** Saves all route bookmarks to local storage, replacing the old ones. */
function writeRouteBookmarks(routes: RouteBookmarks) {
  const stored: StoredRouteBookmarks = {
    routes,
    version: ROUTE_BOOKMARKS_VERSION,
  };
  localStorage.setItem(ROUTE_BOOKMARKS, JSON.stringify(stored));
}

/**
 * Returns the route bookmarks saved in local storage, or an empty object if
 * there are none.
 *
 * @throws `BookmarkError` (`corrupt`) if the stored value is malformed, has an
 *   unsupported version or contains an invalid bookmark.
 */
export function fetchStoredRouteBookmarks(): RouteBookmarks {
  return readStoredRouteBookmarks();
}

/**
 * Saves a route bookmark to local storage, replacing any for the same route.
 * A `desc` or `type` that isn't a string is saved as `""`.
 *
 * @returns All the route bookmarks, including the new one.
 * @throws `BookmarkError` (`invalidInput`) if `route.route` is not a positive integer.
 * @throws `BookmarkError` if the saved route bookmarks can't be read.
 */
export function storeRouteBookmark(route: RouteBookmark): RouteBookmarks {
  if (!route || !Number.isInteger(route.route) || route.route <= 0) {
    throw new BookmarkError(
      "A valid route is required to create a bookmark.",
      "invalidInput",
    );
  }

  const routes = readStoredRouteBookmarks();
  routes[route.route] = {
    desc: typeof route.desc === "string" ? route.desc : "",
    route: route.route,
    type: typeof route.type === "string" ? route.type : "",
  };
  writeRouteBookmarks(routes);
  return routes;
}

/**
 * Deletes a route bookmark from local storage, and clears any Home or Work
 * shortcut that points to it.
 *
 * @returns The remaining route bookmarks.
 * @throws `BookmarkError` (`invalidInput`) if `routeId` is not a positive integer.
 * @throws `BookmarkError` if the saved route bookmarks can't be read.
 */
export function removeStoredRouteBookmark(routeId: number): RouteBookmarks {
  if (!Number.isInteger(routeId) || routeId <= 0) {
    throw new BookmarkError(
      "A valid route ID is required to remove a bookmark.",
      "invalidInput",
    );
  }

  const routes = readStoredRouteBookmarks();
  delete routes[routeId];
  writeRouteBookmarks(routes);
  removeShortcutsForBookmark("route", routeId);
  return routes;
}
