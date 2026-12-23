/** A box on a map, in CSS pixels from the map's top-left corner. */
export interface MapBox {
  /** The distance from the map's left edge to the box's left edge. */
  left: number;
  /** The distance from the map's top edge to the box's top edge. */
  top: number;
  /** The distance from the map's left edge to the box's right edge. */
  right: number;
  /** The distance from the map's top edge to the box's bottom edge. */
  bottom: number;
}

/**
 * Returns how far to move a box along one side of the map so it's inside,
 * with `margin` to spare. Positive moves it toward the start of the map. When
 * the box is longer than the map, its start is kept in view.
 */
function shift(start: number, end: number, length: number, margin: number) {
  const pastEnd = end - (length - margin);
  if (pastEnd > 0) return Math.min(pastEnd, start - margin);
  const beforeStart = margin - start;
  if (beforeStart > 0) return -Math.min(beforeStart, length - margin - end);
  return 0;
}

/**
 * Returns how far to pan a map so that `box`, such as a popup and the point it
 * belongs to, is inside the map with `margin` to spare on each side.
 *
 * @param box - The box to show.
 * @param size - The map's width and height, in CSS pixels.
 * @param margin - The space to leave between the box and the map's edges, in
 *   CSS pixels.
 * @returns The `[x, y]` offset to pass to Mapbox's `panBy`, in CSS pixels.
 *   `[0, 0]` when the box is already inside. When the box is bigger than the
 *   map, its top-left corner is kept in view.
 */
export function popupPanOffset(
  box: MapBox,
  size: { width: number; height: number },
  margin: number,
): [number, number] {
  return [
    shift(box.left, box.right, size.width, margin),
    shift(box.top, box.bottom, size.height, margin),
  ];
}
