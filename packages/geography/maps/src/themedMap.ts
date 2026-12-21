import mapboxgl from "mapbox-gl";
import type { MapOptions } from "mapbox-gl";
import { mapboxLocale } from "./i18n/mapboxLocale";

/** The app's color theme, as a map needs it. */
export interface MapTheme {
  /** Returns the Mapbox Standard light preset for the current theme. */
  lightPreset(): "day" | "night";
  /**
   * Registers a listener to call when the theme changes.
   *
   * @returns A function that removes the listener.
   */
  subscribe(listener: () => void): () => void;
}

/**
 * Creates a Mapbox Standard map whose lighting follows the app's theme.
 *
 * The map's own control text, such as its "Map" label, comes from the `maps`
 * catalog in the active language. The map switches between day and night
 * lighting when the theme changes,
 * and stops listening to the theme when the map is removed.
 *
 * @param options - The Mapbox map options. The style is always Mapbox
 *   Standard.
 * @param theme - The theme to follow.
 * @returns The new map.
 */
export function createThemedMap(
  options: Omit<MapOptions, "style" | "config">,
  theme: MapTheme,
) {
  const map = new mapboxgl.Map({
    locale: mapboxLocale(),
    ...options,
    style: "mapbox://styles/mapbox/standard",
    config: { basemap: { lightPreset: theme.lightPreset() } },
  });
  let styleReady = false;

  function updateTheme() {
    if (
      styleReady &&
      map.getConfigProperty("basemap", "lightPreset") !== theme.lightPreset()
    ) {
      map.setConfigProperty("basemap", "lightPreset", theme.lightPreset());
    }
  }

  function onStyleLoad() {
    styleReady = true;
    updateTheme();
  }

  const unsubscribe = theme.subscribe(updateTheme);
  map.on("style.load", onStyleLoad);
  map.on("remove", cleanup);

  function cleanup() {
    unsubscribe();
    map.off("style.load", onStyleLoad);
    map.off("remove", cleanup);
  }

  return map;
}
