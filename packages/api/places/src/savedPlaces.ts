import { useEffect, useState } from "react";
import { InterestPlace, placeCategoryForId } from "./places";

/** The `localStorage` key that saved places are stored under, as a JSON array of `{ id, name }`. */
export const SAVED_PLACES_KEY = "SAVED_PLACES_V1";
/** The user's saved places, mapping each place id to the place's name when it was saved. */
export type SavedPlaces = Record<string, string>;
/**
 * Reads the saved places from `localStorage`.
 *
 * @returns The saved places, or an empty object if none have been stored.
 * @throws `SyntaxError` if the stored value is not valid JSON.
 * @throws `Error` if the stored value is not a list of places with known, unique ids and non-empty
 * names.
 */
export function readSavedPlaces(): SavedPlaces {
  const value: unknown = JSON.parse(localStorage.getItem(SAVED_PLACES_KEY) ?? "[]");
  if (!Array.isArray(value) || !value.every(entry => entry && typeof entry === "object" &&
    typeof entry.id === "string" && entry.id.length <= 200 && placeCategoryForId(entry.id) &&
    typeof entry.name === "string" && entry.name.trim() && entry.name.length <= 500) ||
    new Set(value.map(entry => entry.id)).size !== value.length) throw new Error("Invalid saved places");
  return Object.fromEntries(value.map(entry => [entry.id, entry.name]));
}
/** The saved places and the actions that change them, returned by {@link useSavedPlaces}. */
export interface SavedPlaceControls {
  /** The saved places. Empty when they could not be read. */
  saved: SavedPlaces;
  /** A message to show the user when reading or writing saved places failed, or `undefined`. */
  error?: string;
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
 * @returns The saved places; or, if they could not be read, no places, an `error` message to show,
 * and `unreadable` set so the hook doesn't overwrite the stored data.
 */
function readState(): { saved: SavedPlaces; error?: string; unreadable?: boolean } {
  try { return { saved: readSavedPlaces() }; }
  catch (error) {
    console.warn("Could not read saved places.", error);
    return { saved: {}, unreadable: true, error: "Saved places could not be read on this device. Existing data has not been overwritten. Retry to read it again." };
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
      if (event.key === SAVED_PLACES_KEY || event.key === null) setState(readState());
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  function write(id: string, place?: InterestPlace) {
    if (state.unreadable) return;
    try {
      // Re-read before writing so changes from another tab are not overwritten.
      const saved = readSavedPlaces();
      if (place && !saved[id]) saved[id] = place.name;
      else delete saved[id];
      localStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(Object.entries(saved).map(([key, name]) => ({ id: key, name }))));
      setState({ saved });
    } catch (error) {
      console.warn("Could not update saved places.", error);
      setState(previous => ({ ...previous, error: "Saved places could not be updated on this device. Your changes were not saved. Retry before trying again." }));
    }
  }
  return { saved: state.saved, error: state.error, retry,
    toggle: place => write(place.id, place), remove: id => write(id) };
}
