import type { MapOptions } from "mapbox-gl";
import { createThemedMap as createMap } from "@overworld/maps";
import type { MapTheme } from "@overworld/maps";

/**
 * The map theme that matches the page's `data-theme` attribute: the night
 * preset in dark mode and the day preset otherwise.
 */
const theme: MapTheme = {
  lightPreset: () =>
    document.documentElement.dataset.theme === "dark" ? "night" : "day",
  subscribe(listener) {
    const observer = new MutationObserver(listener);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  },
};

/**
 * Creates a Mapbox map whose light preset follows the app's light or dark
 * theme, including when the theme changes.
 */
export function createThemedMap(options: Omit<MapOptions, "style" | "config">) {
  return createMap(options, theme);
}
