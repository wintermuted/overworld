import { LatLngCoords } from "../components/NearbyMapV2";

/**
 * How long the dot pulses after the map first draws it, in milliseconds. It
 * then stays still, so the movement stops within the 5 seconds WCAG 2.2.2
 * allows.
 */
export const PULSE_DURATION_MS = 3000;

/** How long one pulse of the dot takes, in milliseconds. */
const PULSE_PERIOD_MS = 1000;

/**
 * Creates a Mapbox image of a red dot that pulses for
 * {@link PULSE_DURATION_MS} and then stays still. With
 * `prefers-reduced-motion` it's still from the start. While it pulses it
 * repaints the map on every frame.
 */
function getPulsingDot(map: unknown) {
  const size = 200;
  const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let start: number | undefined;
  let still = false;

  return {
    data: new Uint8Array(size * size * 4),
    height: size,
    // When the layer is added to the map,
    // get the rendering context for the map canvas.
    onAdd() {
      const canvas = document.createElement("canvas");
      canvas.width = this.width;
      canvas.height = this.height;
      this.context = canvas.getContext("2d");
    },
    width: size,

    // Call once before every frame where the icon will be used.
    render() {
      if (still) return false;
      const now = performance.now();
      start ??= now;
      const elapsed = now - start;
      still = !!motion?.matches || elapsed >= PULSE_DURATION_MS;
      const t = still ? 0 : (elapsed % PULSE_PERIOD_MS) / PULSE_PERIOD_MS;

      const radius = (size / 2) * 0.3;
      const outerRadius = (size / 2) * 0.7 * t + radius;
      const context = this.context;

      // Draw the outer circle.
      context.clearRect(0, 0, this.width, this.height);
      context.beginPath();
      context.arc(this.width / 2, this.height / 2, outerRadius, 0, Math.PI * 2);
      context.fillStyle = `rgba(255, 200, 200, ${1 - t})`;
      context.fill();

      // Draw the inner circle.
      context.beginPath();
      context.arc(this.width / 2, this.height / 2, radius, 0, Math.PI * 2);
      context.fillStyle = "rgba(255, 100, 100, 1)";
      context.strokeStyle = "white";
      context.lineWidth = 2 + 4 * (1 - t);
      context.fill();
      context.stroke();

      // Update this image's data with data from the canvas.
      this.data = context.getImageData(0, 0, this.width, this.height).data;

      // Repaint the map on every frame while the dot pulses. Once it's still,
      // this was its last change.
      // @ts-ignore
      if (!still) map.triggerRepaint();

      // Return `true` to let the map know that the image was updated.
      return true;
    },
  };
}

/**
 * Adds a dot to a Mapbox map at the user's location. It pulses for a few
 * seconds, or not at all with `prefers-reduced-motion`. Does nothing if
 * `currentLocation` is not set.
 *
 * @param map - The Mapbox map to add the dot to.
 * @param currentLocation - The user's location, as `[lng, lat]`.
 */
export function setCurrentLocationMarker(
  map: unknown,
  currentLocation: LatLngCoords,
) {
  if (currentLocation) {
    const pulsingDot = getPulsingDot(map);
    // @ts-ignore
    map.addImage("pulsing-dot", pulsingDot, { pixelRatio: 2 });
    // @ts-ignore
    map.addSource("dot-point", {
      data: {
        features: [
          {
            geometry: {
              coordinates: currentLocation, // icon position [lng, lat]
              type: "Point",
            },
            type: "Feature",
          },
        ],
        type: "FeatureCollection",
      },
      type: "geojson",
    });
    // @ts-ignore
    map.addLayer({
      id: "layer-with-pulsing-dot",
      layout: {
        "icon-image": "pulsing-dot",
      },
      source: "dot-point",
      type: "symbol",
    });
  }
}
