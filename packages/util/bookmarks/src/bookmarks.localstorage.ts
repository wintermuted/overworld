import { omit } from "lodash";
import type { StopLocation } from "@overworld/trimet-client";
import { removeShortcutsForBookmark } from "./bookmarkShortcuts";

/** The local storage key for the saved stop bookmarks. */
export const BOOKMARKS = "BOOKMARKS";

/** The saved stop bookmarks, by location ID. */
export interface StoredBookmarks {
  /** The bookmarked stop with a location ID. */
  [locationId: number]: StopLocation;
}

/**
 * Returns the stop bookmarks saved in local storage, or an empty object if
 * there are none.
 *
 * @throws `SyntaxError` if the stored value is not valid JSON.
 */
export function fetchStoredBookmarks(): StoredBookmarks {
  return JSON.parse(localStorage.getItem(BOOKMARKS) ?? "null") || {};
}

/** Saves all stop bookmarks to local storage, replacing the old ones. */
function updateBookmarks(existingBookmarks: StoredBookmarks) {
  localStorage.setItem(BOOKMARKS, JSON.stringify(existingBookmarks));
}

/**
 * Saves a stop as a bookmark in local storage, keyed by its `locid`, or by its
 * `id` when it has no `locid`. Replaces any bookmark with the same key.
 */
export function storeLocationBookmark(stopLocation: StopLocation) {
  const existingBookmarks = fetchStoredBookmarks();
  const id = stopLocation.locid ? stopLocation.locid : stopLocation.id;

  existingBookmarks[id] = stopLocation;

  updateBookmarks(existingBookmarks);
}

/**
 * Deletes a stop bookmark from local storage, and clears any Home or Work
 * shortcut that points to it.
 */
export function removeStoredBookmark(locationId: number) {
  const bookmarks = fetchStoredBookmarks();
  const updatedBookmarks = omit(bookmarks, locationId);

  updateBookmarks(updatedBookmarks);
  removeShortcutsForBookmark("stop", locationId);
}
