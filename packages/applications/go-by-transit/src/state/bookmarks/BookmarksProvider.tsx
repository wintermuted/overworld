import React, { createContext, useContext, useMemo, useReducer } from "react";
import { useTranslation } from "react-i18next";
import {
  addStoredRouteToBookmarkGroup,
  bookmarkErrorCode,
  fetchStoredBookmarkSections,
  fetchStoredBookmarks,
  fetchStoredRouteBookmarkGroups,
  fetchStoredRouteBookmarks,
  removeAllStoredBookmarksInSection,
  removeStoredBookmark,
  removeStoredBookmarkFromSection,
  removeStoredBookmarkSection,
  removeStoredRouteBookmark,
  removeStoredRouteBookmarkGroup,
  removeStoredRouteFromAllBookmarkGroups,
  removeStoredRouteFromBookmarkGroup,
  storeBookmarkSection,
  storeLocationBookmark,
  storeRouteBookmark,
  updateStoredBookmarkSection,
  updateStoredBookmarkSectionName,
  type BookmarkErrorCode,
  type BookmarkSectionsProps,
  type RouteBookmark,
  type RouteBookmarkGroups,
  type RouteBookmarks,
  type StoredBookmarks,
} from "@overworld/bookmarks";
import type { StopLocation } from "@overworld/trimet-client";
import { bookmarkErrorText } from "../../i18n/errorText";

/**
 * The kinds of bookmark data, each stored and reported on separately.
 *
 * - `stops`: bookmarked stops.
 * - `routes`: bookmarked routes.
 * - `sections`: bookmark sections and the stops in them.
 * - `routeGroups`: the routes in each bookmark section.
 */
type Domain = "stops" | "routes" | "sections" | "routeGroups";
/** Storage error codes, by kind of bookmark data. */
type BookmarkErrorCodes = Partial<Record<Domain, BookmarkErrorCode>>;

/** The user's bookmarks, loaded from local storage. */
interface BookmarkState {
  /** The bookmarked stops. */
  stops: StoredBookmarks;
  /** The bookmarked routes. */
  routes: RouteBookmarks;
  /** The bookmark sections and the stops in them. */
  sections: BookmarkSectionsProps;
  /** The routes in each bookmark section. */
  routeGroups: RouteBookmarkGroups;
  /** The name typed into the new bookmark section field. */
  sectionName: string;
  /** The error codes of storage reads or writes that failed. */
  errorCodes: BookmarkErrorCodes;
}

/**
 * A change to the bookmark state. Each data type replaces that kind of data and
 * clears its error; `sectionName` sets the new section name; `error` records a
 * storage error.
 */
type Action =
  | { type: "stops"; value: StoredBookmarks }
  | { type: "routes"; value: RouteBookmarks }
  | { type: "sections"; value: BookmarkSectionsProps }
  | { type: "routeGroups"; value: RouteBookmarkGroups }
  | { type: "sectionName"; value: string }
  | { type: "error"; domain: Domain; code: BookmarkErrorCode };

/** Returns the bookmark state after applying an {@link Action}. */
function reducer(state: BookmarkState, action: Action): BookmarkState {
  if (action.type === "sectionName") {
    return { ...state, sectionName: action.value };
  }
  if (action.type === "error") {
    return {
      ...state,
      errorCodes: { ...state.errorCodes, [action.domain]: action.code },
    };
  }
  return {
    ...state,
    [action.type]: action.value,
    errorCodes: { ...state.errorCodes, [action.type]: undefined },
  };
}

/**
 * Reads all bookmarks from local storage. Data that can't be read starts empty
 * and has its error recorded.
 */
function loadInitialState(): BookmarkState {
  const errorCodes: BookmarkErrorCodes = {};
  function read<T>(domain: Domain, load: () => T, empty: T): T {
    try {
      return load();
    } catch (error) {
      console.warn(`Could not load bookmark ${domain}.`, error);
      errorCodes[domain] = bookmarkErrorCode(error);
      return empty;
    }
  }
  return {
    stops: read("stops", fetchStoredBookmarks, {}),
    routes: read("routes", fetchStoredRouteBookmarks, {}),
    sections: read("sections", fetchStoredBookmarkSections, {}),
    routeGroups: read("routeGroups", fetchStoredRouteBookmarkGroups, {}),
    sectionName: "",
    errorCodes,
  };
}

/**
 * Creates the actions that change bookmarks. Each one writes to local storage
 * and updates the state; storage errors are recorded in the state instead of
 * thrown.
 */
function createCommands(dispatch: React.Dispatch<Action>) {
  function run(domain: Domain, operation: () => void) {
    try {
      operation();
    } catch (error) {
      console.warn(`Could not save bookmark ${domain}.`, error);
      dispatch({ type: "error", domain, code: bookmarkErrorCode(error) });
    }
  }

  function updateSections(write: () => void) {
    run("sections", () => {
      write();
      dispatch({ type: "sections", value: fetchStoredBookmarkSections() });
    });
  }

  function updateGroups(write: () => RouteBookmarkGroups) {
    run("routeGroups", () => {
      dispatch({ type: "routeGroups", value: write() });
    });
  }

  return {
    /** Sets the name typed into the new bookmark section field. */
    setSectionName(value: string) {
      dispatch({ type: "sectionName", value });
    },
    /** Bookmarks a stop. */
    bookmarkStop(stop: StopLocation) {
      run("stops", () => {
        storeLocationBookmark(stop);
        dispatch({ type: "stops", value: fetchStoredBookmarks() });
      });
    },
    /** Removes a stop bookmark, by stop location ID. */
    removeStop(locationId: number) {
      run("stops", () => {
        removeStoredBookmark(locationId);
        dispatch({ type: "stops", value: fetchStoredBookmarks() });
      });
    },
    /** Bookmarks a route. */
    bookmarkRoute(route: RouteBookmark) {
      run("routes", () => {
        dispatch({ type: "routes", value: storeRouteBookmark(route) });
      });
    },
    /**
     * Removes a route from every bookmark section, then removes its bookmark.
     * The bookmark is kept if the sections can't be updated.
     */
    removeRoute(routeId: number) {
      let groupsRemoved = false;
      run("routeGroups", () => {
        const value = removeStoredRouteFromAllBookmarkGroups(routeId);
        dispatch({ type: "routeGroups", value });
        groupsRemoved = true;
      });
      if (groupsRemoved) {
        run("routes", () => {
          dispatch({
            type: "routes",
            value: removeStoredRouteBookmark(routeId),
          });
        });
      }
    },
    /**
     * Creates an empty bookmark section with the next free ID, and clears the
     * new section name.
     */
    createSection(name: string) {
      run("sections", () => {
        const sections = fetchStoredBookmarkSections();
        const nextId = Math.max(-1, ...Object.keys(sections).map(Number)) + 1;
        storeBookmarkSection(nextId, { name, order: 0, bookmarkedStops: [] });
        dispatch({ type: "sections", value: fetchStoredBookmarkSections() });
        dispatch({ type: "sectionName", value: "" });
      });
    },
    /**
     * Removes a bookmark section's routes, then the section itself. The section
     * is kept if its routes can't be removed.
     */
    removeSection(sectionId: number) {
      let groupsRemoved = false;
      run("routeGroups", () => {
        dispatch({
          type: "routeGroups",
          value: removeStoredRouteBookmarkGroup(sectionId),
        });
        groupsRemoved = true;
      });
      if (groupsRemoved) {
        updateSections(() => removeStoredBookmarkSection(sectionId));
      }
    },
    /** Renames a bookmark section. */
    renameSection(sectionId: number, name: string) {
      updateSections(() => updateStoredBookmarkSectionName(sectionId, name));
    },
    /** Adds a bookmarked stop to a bookmark section. */
    addStopToSection(sectionId: number, stopId: number) {
      updateSections(() => updateStoredBookmarkSection(sectionId, stopId));
    },
    /** Removes a stop from a bookmark section. */
    removeStopFromSection(sectionId: number, stopId: number) {
      updateSections(() => removeStoredBookmarkFromSection(sectionId, stopId));
    },
    /** Removes every stop from a bookmark section. */
    clearSectionStops(sectionId: number) {
      updateSections(() => removeAllStoredBookmarksInSection(sectionId));
    },
    /** Adds a bookmarked route to a bookmark section. */
    addRouteToSection(sectionId: number, routeId: number) {
      updateGroups(() => addStoredRouteToBookmarkGroup(sectionId, routeId));
    },
    /** Removes a route from a bookmark section. */
    removeRouteFromSection(sectionId: number, routeId: number) {
      updateGroups(() =>
        removeStoredRouteFromBookmarkGroup(sectionId, routeId),
      );
    },
  };
}

const BookmarkStateContext = createContext<BookmarkState | undefined>(
  undefined,
);
const BookmarkCommandsContext = createContext<
  ReturnType<typeof createCommands> | undefined
>(undefined);

/**
 * Provides the user's bookmarks, and actions that change them, to its
 * children. Bookmarks are read from local storage once, on mount.
 */
export function BookmarksProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);
  const commands = useMemo(() => createCommands(dispatch), [dispatch]);
  return (
    <BookmarkCommandsContext.Provider value={commands}>
      <BookmarkStateContext.Provider value={state}>
        {children}
      </BookmarkStateContext.Provider>
    </BookmarkCommandsContext.Provider>
  );
}

/**
 * Returns the user's bookmarks and any storage errors.
 *
 * @throws `Error` if called outside a {@link BookmarksProvider}.
 */
export function useBookmarks() {
  const state = useContext(BookmarkStateContext);
  if (!state) throw new Error("Bookmark consumers require BookmarksProvider.");
  return state;
}

/**
 * Returns the actions that change bookmarks and save them to local storage.
 *
 * @throws `Error` if called outside a {@link BookmarksProvider}.
 */
export function useBookmarkCommands() {
  const commands = useContext(BookmarkCommandsContext);
  if (!commands)
    throw new Error("Bookmark commands require BookmarksProvider.");
  return commands;
}

/**
 * Returns the storage error code for some kinds of bookmark data. When several
 * kinds failed, the first one's code is returned.
 *
 * @param domains - The kinds of data to report on. When left out, all kinds
 *   are reported.
 * @returns The error code, or `undefined` if there are no errors.
 */
export function useBookmarkError(
  ...domains: Domain[]
): BookmarkErrorCode | undefined {
  const { errorCodes } = useBookmarks();
  const codes = domains.length
    ? domains.map((domain) => errorCodes[domain])
    : Object.values(errorCodes);
  return codes.find(Boolean);
}

/** Shows an alert when bookmarks can't be read from or saved to storage. */
export function BookmarkStorageErrors() {
  const { t } = useTranslation();
  const errorCode = useBookmarkError();
  return errorCode ? (
    <p role="alert">
      {t("bookmarks.storageError", {
        reason: bookmarkErrorText(t, errorCode),
      })}
    </p>
  ) : null;
}
