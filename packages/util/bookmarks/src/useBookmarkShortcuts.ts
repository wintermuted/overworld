import { useCallback, useEffect, useState } from "react";
import {
  readBookmarkShortcuts,
  setBookmarkShortcut,
  subscribeBookmarkShortcuts,
  SHORTCUTS,
} from "./bookmarkShortcuts";
import type { BookmarkShortcuts, ShortcutKey } from "./bookmarkShortcuts";
import { BookmarkError } from "./errors";

const EMPTY_BOOKMARKS: Record<number, unknown> = {};

/**
 * Why the bookmark shortcuts failed: `readFailed` if they couldn't be read, or
 * `saveFailed` if a change couldn't be saved.
 */
export type BookmarkShortcutsErrorCode = "readFailed" | "saveFailed";

/**
 * Reads the saved bookmark shortcuts, catching storage errors.
 *
 * @returns The shortcuts, or no shortcuts and the `readFailed` error code if
 *   they could not be read.
 */
function loadShortcuts(): {
  shortcuts: BookmarkShortcuts;
  errorCode?: BookmarkShortcutsErrorCode;
} {
  try {
    return { shortcuts: readBookmarkShortcuts() };
  } catch (error) {
    console.warn("Could not read bookmark shortcuts.", error);
    return { shortcuts: {}, errorCode: "readFailed" };
  }
}

/**
 * Returns the Home and Work bookmark shortcuts and a way to change them.
 *
 * Rereads the shortcuts when they change in this or another tab, and when
 * `stops` or `routes` change.
 *
 * @param stops - The stop bookmarks, by location ID, that stop shortcuts can
 *   point to. Defaults to none.
 * @param routes - The route bookmarks, by route ID, that route shortcuts can
 *   point to. Defaults to none.
 * @returns An object with:
 *   - `shortcuts`: the bookmark ID for each shortcut that is set;
 *   - `errorCode`: why reading or saving failed, if it did. Map it to text
 *     for the user;
 *   - `setShortcut(key, id)`: saves a shortcut to local storage, or clears it
 *     when `id` is `undefined`. The ID must be a bookmark of the shortcut's
 *     kind;
 *   - `refresh()`: rereads the shortcuts from local storage.
 */
export function useBookmarkShortcuts(
  stops: Record<number, unknown> = EMPTY_BOOKMARKS,
  routes: Record<number, unknown> = EMPTY_BOOKMARKS,
) {
  const [state, setState] = useState(loadShortcuts);
  const refresh = useCallback(() => setState(loadShortcuts()), []);
  useEffect(() => {
    const unsubscribe = subscribeBookmarkShortcuts(refresh);
    refresh();
    return unsubscribe;
  }, [stops, routes, refresh]);

  const setShortcut = useCallback(
    (key: ShortcutKey, id?: number) => {
      try {
        const slot = SHORTCUTS.find((slot) => slot.key === key);
        if (!slot)
          throw new BookmarkError("Unknown bookmark shortcut.", "invalidInput");
        const shortcuts = setBookmarkShortcut(
          key,
          id,
          slot.kind === "stop" ? stops : routes,
        );
        setState({ shortcuts });
      } catch (error) {
        console.warn("Could not save bookmark shortcut.", error);
        setState((previous) => ({
          ...previous,
          errorCode: "saveFailed",
        }));
      }
    },
    [stops, routes],
  );
  return { ...state, setShortcut, refresh };
}
