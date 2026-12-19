import { useCallback, useEffect, useState } from "react";
import { readBookmarkShortcuts, setBookmarkShortcut, subscribeBookmarkShortcuts, SHORTCUTS } from "./bookmarkShortcuts";
import type { BookmarkShortcuts, ShortcutKey } from "./bookmarkShortcuts";

const EMPTY_BOOKMARKS: Record<number, unknown> = {};

/**
 * Reads the saved bookmark shortcuts, catching storage errors.
 *
 * @returns The shortcuts, or no shortcuts and a user-facing `error` message
 *   if they could not be read.
 */
function loadShortcuts(): { shortcuts: BookmarkShortcuts; error?: string } {
  try {
    return { shortcuts: readBookmarkShortcuts() };
  } catch (error) {
    console.warn("Could not read bookmark shortcuts.", error);
    return { shortcuts: {}, error: "Could not read Home and Work shortcuts on this device." };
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
 *   - `error`: a user-facing message if reading or saving failed;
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

  const setShortcut = useCallback((key: ShortcutKey, id?: number) => {
    try {
      const slot = SHORTCUTS.find(slot => slot.key === key);
      if (!slot) throw new Error("Unknown bookmark shortcut.");
      const shortcuts = setBookmarkShortcut(key, id, slot.kind === "stop" ? stops : routes);
      setState({ shortcuts });
    } catch (error) {
      console.warn("Could not save bookmark shortcut.", error);
      setState(previous => ({
        ...previous, error: "Could not save the shortcut. Check your browser storage and try again.",
      }));
    }
  }, [stops, routes]);
  return { ...state, setShortcut, refresh };
}
