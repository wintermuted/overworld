import { useEffect, useState } from "react";
import { InterestPlace, osmElementForId, placeCategoryForId } from "./places";

/**
 * The `localStorage` key that saved places are stored under, as a JSON array of `{ id, name }`,
 * where `name` is left out for a place the source doesn't name.
 */
export const SAVED_PLACES_KEY = "SAVED_PLACES_V1";
/** A place the user has saved. */
export interface SavedPlace {
  /**
   * The place's name in its source when it was saved. Never empty. Left out for a place the
   * source doesn't name, which the app names from its id.
   */
  name?: string;
}
/** The user's saved places, by place id. */
export type SavedPlaces = Record<string, SavedPlace>;
/**
 * Returns whether a stored name is the English name that saved places got before the app named
 * places that their source doesn't, such as `Playground (OSM node 123)` for
 * `osm:playground:node:123`. Such names are dropped when read, so the app names the place in the
 * current language.
 */
function legacyGeneratedName(id: string, name: string) {
  const element = osmElementForId(id);
  return Boolean(
    element && name.endsWith(` (OSM ${element.type} ${element.id})`),
  );
}
/**
 * Reads the saved places from `localStorage`.
 *
 * @returns The saved places, or an empty object if none have been stored.
 * @throws `SyntaxError` if the stored value is not valid JSON.
 * @throws `Error` if the stored value is not a list of places with known, unique ids and names
 * that are left out or not empty.
 */
export function readSavedPlaces(): SavedPlaces {
  return parseSavedPlaces(
    JSON.parse(localStorage.getItem(SAVED_PLACES_KEY) ?? "[]"),
  );
}
/**
 * Returns the saved places in a value parsed from the JSON that {@link SAVED_PLACES_KEY} holds,
 * such as one read from a backup.
 *
 * @throws `Error` if the value is not a list of places with known, unique ids and names that are
 * left out or not empty.
 */
export function parseSavedPlaces(value: unknown): SavedPlaces {
  if (
    !Array.isArray(value) ||
    !value.every(
      (entry) =>
        entry &&
        typeof entry === "object" &&
        typeof entry.id === "string" &&
        entry.id.length <= 200 &&
        placeCategoryForId(entry.id) &&
        (entry.name === undefined ||
          (typeof entry.name === "string" &&
            entry.name.trim() &&
            entry.name.length <= 500)),
    ) ||
    new Set(value.map((entry) => entry.id)).size !== value.length
  )
    throw new Error("Invalid saved places");
  return Object.fromEntries(
    value.map(({ id, name }: { id: string; name?: string }) => [
      id,
      name === undefined || legacyGeneratedName(id, name) ? {} : { name },
    ]),
  );
}
/**
 * Why saved places failed: `readFailed` if they couldn't be read, so changes are blocked until a
 * retry, or `saveFailed` if a change couldn't be saved.
 */
export type SavedPlacesErrorCode = "readFailed" | "saveFailed";
/** The saved places and the actions that change them, returned by {@link useSavedPlaces}. */
export interface SavedPlaceControls {
  /** The saved places. Empty when they could not be read. */
  saved: SavedPlaces;
  /** Why reading or writing saved places failed, or `undefined`. Map it to text for the user. */
  errorCode?: SavedPlacesErrorCode;
  /** Saves a place, or removes it if it is already saved. */
  toggle: (place: InterestPlace) => void;
  /** Removes the place with an id from the saved places. */
  remove: (id: string) => void;
  /** Reads the saved places from `localStorage` again and clears any error. */
  retry: () => void;
}
/**
 * Reads the saved places for {@link useSavedPlaces}, catching and logging read errors.
 *
 * @returns The saved places; or, if they could not be read, no places, the `readFailed` error code,
 * and `unreadable` set so the hook doesn't overwrite the stored data.
 */
function readState(): {
  saved: SavedPlaces;
  errorCode?: SavedPlacesErrorCode;
  unreadable?: boolean;
} {
  try {
    return { saved: readSavedPlaces() };
  } catch (error) {
    console.warn("Could not read saved places.", error);
    return { saved: {}, unreadable: true, errorCode: "readFailed" };
  }
}
/**
 * Returns the user's saved places and actions to change them.
 *
 * Changes are written to `localStorage` under {@link SAVED_PLACES_KEY}, after reading it again so
 * changes made in other tabs are kept. Changes from other tabs are picked up through `storage`
 * events. While the stored data can't be read, `toggle` and `remove` do nothing, so the data is
 * not overwritten.
 */
export function useSavedPlaces(): SavedPlaceControls {
  const [state, setState] = useState(readState);
  const retry = () => setState(readState());
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key === SAVED_PLACES_KEY || event.key === null)
        setState(readState());
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  function write(id: string, place?: InterestPlace) {
    if (state.unreadable) return;
    try {
      // Re-read before writing so changes from another tab are not overwritten.
      const saved = readSavedPlaces();
      if (place && !saved[id])
        saved[id] = place.name ? { name: place.name } : {};
      else delete saved[id];
      localStorage.setItem(
        SAVED_PLACES_KEY,
        JSON.stringify(
          Object.entries(saved).map(([key, { name }]) => ({ id: key, name })),
        ),
      );
      setState({ saved });
    } catch (error) {
      console.warn("Could not update saved places.", error);
      setState((previous) => ({ ...previous, errorCode: "saveFailed" }));
    }
  }
  return {
    saved: state.saved,
    errorCode: state.errorCode,
    retry,
    toggle: (place) => write(place.id, place),
    remove: (id) => write(id),
  };
}
