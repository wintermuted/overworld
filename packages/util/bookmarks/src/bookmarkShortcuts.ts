import { BookmarkError } from "./errors";

/** The local storage key for the saved Home and Work bookmark shortcuts. */
export const BOOKMARK_SHORTCUTS = "BOOKMARK_SHORTCUTS_V1";
const SHORTCUT_CHANGE_EVENT = "trimet-bookmark-shortcuts-changed";

/**
 * Calls a listener whenever the bookmark shortcuts change, in this tab or in
 * another one.
 *
 * @returns A function that stops listening.
 */
export function subscribeBookmarkShortcuts(listener: () => void): () => void {
  const storageChanged = (event: StorageEvent) => {
    if (event.key === BOOKMARK_SHORTCUTS || event.key === null) listener();
  };
  window.addEventListener("storage", storageChanged);
  window.addEventListener(SHORTCUT_CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", storageChanged);
    window.removeEventListener(SHORTCUT_CHANGE_EVENT, listener);
  };
}

/** Tells listeners in this tab that the bookmark shortcuts changed. */
function notifyShortcutChange() {
  if (typeof window !== "undefined")
    window.dispatchEvent(new Event(SHORTCUT_CHANGE_EVENT));
}

/**
 * The Home and Work shortcut slots, with their labels and whether each points
 * to a stop or a route bookmark.
 */
export const SHORTCUTS = [
  { key: "home_location", label: "Home stop", kind: "stop" },
  { key: "work_location", label: "Work stop", kind: "stop" },
  { key: "home_commute", label: "Home commute", kind: "route" },
  { key: "work_commute", label: "Work commute", kind: "route" },
] as const;

/** The key of a shortcut slot in {@link SHORTCUTS}. */
export type ShortcutKey = (typeof SHORTCUTS)[number]["key"];
/** The bookmark ID each shortcut points to. Unset shortcuts are left out. */
export type BookmarkShortcuts = Partial<Record<ShortcutKey, number>>;

/** Returns whether a value is a valid bookmark ID: a positive safe integer. */
function isBookmarkId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

/**
 * Returns the bookmark shortcuts saved in local storage, skipping unknown
 * keys and invalid IDs.
 *
 * @throws `SyntaxError` if the stored value is not valid JSON.
 * @throws `BookmarkError` (`corrupt`) if the stored value is not an object.
 */
export function readBookmarkShortcuts(): BookmarkShortcuts {
  const stored: unknown = JSON.parse(
    localStorage.getItem(BOOKMARK_SHORTCUTS) ?? "{}",
  );
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    throw new BookmarkError("Invalid bookmark shortcuts", "corrupt");
  }
  const shortcuts: BookmarkShortcuts = {};
  for (const { key } of SHORTCUTS) {
    const id = (stored as Record<string, unknown>)[key];
    if (isBookmarkId(id)) shortcuts[key] = id;
  }
  return shortcuts;
}

/**
 * Returns the bookmark shortcuts saved in local storage, or no shortcuts if
 * they can't be read.
 */
export function readAvailableBookmarkShortcuts(): BookmarkShortcuts {
  try {
    return readBookmarkShortcuts();
  } catch (error) {
    console.warn("Could not read bookmark shortcuts.", error);
    return {};
  }
}

/**
 * Points a shortcut at a bookmark, or clears it, saves the result to local
 * storage and notifies listeners.
 *
 * @param key - The shortcut to change.
 * @param id - The ID of the bookmark to point to, or `undefined` to clear the
 *   shortcut.
 * @param bookmarks - The existing bookmarks, by ID, that `id` must be one of.
 * @returns The updated shortcuts.
 * @throws `BookmarkError` (`invalidInput`) if `id` is not the ID of a bookmark in `bookmarks`.
 */
export function setBookmarkShortcut(
  key: ShortcutKey,
  id: number | undefined,
  bookmarks: Record<number, unknown>,
): BookmarkShortcuts {
  if (id !== undefined && (!isBookmarkId(id) || !bookmarks[id])) {
    throw new BookmarkError("Choose an existing bookmark.", "invalidInput");
  }
  const shortcuts = readBookmarkShortcuts();
  if (id === undefined) delete shortcuts[key];
  else shortcuts[key] = id;
  localStorage.setItem(BOOKMARK_SHORTCUTS, JSON.stringify(shortcuts));
  notifyShortcutChange();
  return shortcuts;
}

/**
 * Clears the shortcuts that point to a deleted bookmark, saves the result to
 * local storage and notifies listeners. Logs a warning instead of throwing if
 * the shortcuts can't be read or saved.
 *
 * @param kind - The kind of the deleted bookmark.
 * @param id - The ID of the deleted bookmark.
 */
export function removeShortcutsForBookmark(kind: "stop" | "route", id: number) {
  try {
    const shortcuts = readBookmarkShortcuts();
    const matches = SHORTCUTS.filter(
      (slot) => slot.kind === kind && shortcuts[slot.key] === id,
    );
    if (matches.length === 0) return;
    for (const { key } of matches) delete shortcuts[key];
    localStorage.setItem(BOOKMARK_SHORTCUTS, JSON.stringify(shortcuts));
    notifyShortcutChange();
  } catch (error) {
    console.warn("Could not remove shortcut for deleted bookmark.", error);
  }
}
