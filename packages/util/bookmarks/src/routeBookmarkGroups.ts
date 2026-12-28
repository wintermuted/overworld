import { BookmarkError } from "./errors";

/** The local storage key for the saved route bookmark groups. */
export const ROUTE_BOOKMARK_GROUPS = "ROUTE_BOOKMARK_GROUPS_V1";

/** The IDs of the bookmarked routes in each bookmark section, by section ID. */
export interface RouteBookmarkGroups {
  /** The IDs of the routes in a section, without duplicates. */
  [sectionId: number]: number[];
}

/** The versioned format the route bookmark groups are saved in. */
interface StoredRouteBookmarkGroups {
  /** The format version. */
  version: 1;
  /** The route IDs in each bookmark section, by section ID. */
  groups: RouteBookmarkGroups;
}

/**
 * Returns the route bookmark groups in a value parsed from the JSON that
 * {@link ROUTE_BOOKMARK_GROUPS} holds, such as one read from a backup, with
 * duplicate route IDs removed.
 *
 * @throws `BookmarkError` (`corrupt`) if the value has an unsupported format
 *   or version, or contains an invalid group.
 */
export function parseRouteBookmarkGroups(value: unknown): RouteBookmarkGroups {
  const stored = value as StoredRouteBookmarkGroups;
  if (
    !stored ||
    stored.version !== 1 ||
    !stored.groups ||
    typeof stored.groups !== "object" ||
    Array.isArray(stored.groups)
  ) {
    throw new BookmarkError(
      "Stored route groups have an unsupported format.",
      "corrupt",
    );
  }

  return Object.keys(stored.groups).reduce((groups, sectionId) => {
    const numericSectionId = Number(sectionId);
    const routeIds = stored.groups[sectionId];
    if (
      Number.isInteger(numericSectionId) &&
      numericSectionId >= 0 &&
      String(numericSectionId) === sectionId &&
      Array.isArray(routeIds) &&
      routeIds.every((routeId) => Number.isInteger(routeId) && routeId > 0)
    ) {
      groups[numericSectionId] = Array.from(new Set(routeIds));
    } else {
      throw new BookmarkError(
        "Stored route groups contain malformed records.",
        "corrupt",
      );
    }
    return groups;
  }, {} as RouteBookmarkGroups);
}

/**
 * Returns the route bookmark groups saved in local storage, with duplicate
 * route IDs removed, or an empty object if there are none.
 *
 * @throws `BookmarkError` (`corrupt`) if the stored value is malformed, has an
 *   unsupported version or contains an invalid group.
 */
function readStoredGroups(): RouteBookmarkGroups {
  const contents = localStorage.getItem(ROUTE_BOOKMARK_GROUPS);
  if (contents === null) {
    return {};
  }

  let stored: unknown;
  try {
    stored = JSON.parse(contents);
  } catch {
    throw new BookmarkError("Stored route groups are malformed.", "corrupt");
  }
  return parseRouteBookmarkGroups(stored);
}

/** Saves all route bookmark groups to local storage, replacing the old ones. */
function writeStoredGroups(groups: RouteBookmarkGroups) {
  const stored: StoredRouteBookmarkGroups = { groups, version: 1 };
  localStorage.setItem(ROUTE_BOOKMARK_GROUPS, JSON.stringify(stored));
}

/**
 * Returns the route bookmark groups saved in local storage, or an empty object
 * if there are none.
 *
 * @throws `BookmarkError` (`corrupt`) if the stored value is malformed, has an
 *   unsupported version or contains an invalid group.
 */
export function fetchStoredRouteBookmarkGroups(): RouteBookmarkGroups {
  return readStoredGroups();
}

/**
 * Adds a route to a bookmark section's group in local storage, if it isn't
 * there already.
 *
 * @param sectionId - The ID of the bookmark section, a non-negative integer.
 * @param routeId - The ID of the route, a positive integer.
 * @returns All the route bookmark groups after the change.
 * @throws `BookmarkError` (`invalidInput`) if either ID is invalid.
 * @throws `BookmarkError` if the saved groups can't be read.
 */
export function addStoredRouteToBookmarkGroup(
  sectionId: number,
  routeId: number,
): RouteBookmarkGroups {
  if (
    !Number.isInteger(sectionId) ||
    sectionId < 0 ||
    !Number.isInteger(routeId) ||
    routeId <= 0
  ) {
    throw new BookmarkError(
      "Valid section and route IDs are required.",
      "invalidInput",
    );
  }

  const groups = readStoredGroups();
  const routeIds = groups[sectionId] || [];
  if (!routeIds.includes(routeId)) {
    groups[sectionId] = [...routeIds, routeId];
    writeStoredGroups(groups);
  }
  return groups;
}

/**
 * Removes a route from a bookmark section's group in local storage. Deletes
 * the group when it becomes empty.
 *
 * @param sectionId - The ID of the bookmark section, a non-negative integer.
 * @param routeId - The ID of the route, a positive integer.
 * @returns All the route bookmark groups after the change.
 * @throws `BookmarkError` (`invalidInput`) if either ID is invalid.
 * @throws `BookmarkError` if the saved groups can't be read.
 */
export function removeStoredRouteFromBookmarkGroup(
  sectionId: number,
  routeId: number,
): RouteBookmarkGroups {
  if (
    !Number.isInteger(sectionId) ||
    sectionId < 0 ||
    !Number.isInteger(routeId) ||
    routeId <= 0
  ) {
    throw new BookmarkError(
      "Valid section and route IDs are required.",
      "invalidInput",
    );
  }

  const groups = readStoredGroups();
  groups[sectionId] = (groups[sectionId] || []).filter((id) => id !== routeId);
  if (groups[sectionId].length === 0) {
    delete groups[sectionId];
  }
  writeStoredGroups(groups);
  return groups;
}

/**
 * Deletes a bookmark section's route group from local storage.
 *
 * @returns All the route bookmark groups after the change.
 * @throws `BookmarkError` (`invalidInput`) if `sectionId` is not a non-negative integer.
 * @throws `BookmarkError` if the saved groups can't be read.
 */
export function removeStoredRouteBookmarkGroup(
  sectionId: number,
): RouteBookmarkGroups {
  if (!Number.isInteger(sectionId) || sectionId < 0) {
    throw new BookmarkError("A valid section ID is required.", "invalidInput");
  }

  const groups = readStoredGroups();
  delete groups[sectionId];
  writeStoredGroups(groups);
  return groups;
}

/**
 * Removes a route from every bookmark section's group in local storage, and
 * deletes groups that become empty.
 *
 * @returns All the route bookmark groups after the change.
 * @throws `BookmarkError` (`invalidInput`) if `routeId` is not a positive integer.
 * @throws `BookmarkError` if the saved groups can't be read.
 */
export function removeStoredRouteFromAllBookmarkGroups(
  routeId: number,
): RouteBookmarkGroups {
  if (!Number.isInteger(routeId) || routeId <= 0) {
    throw new BookmarkError("A valid route ID is required.", "invalidInput");
  }

  const groups = readStoredGroups();
  Object.keys(groups).forEach((sectionId) => {
    groups[sectionId] = groups[sectionId].filter((id) => id !== routeId);
    if (groups[sectionId].length === 0) {
      delete groups[sectionId];
    }
  });
  writeStoredGroups(groups);
  return groups;
}
