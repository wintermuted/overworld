import type { Geometry, Position } from "geojson";

/** A map area as `[west, south, east, north]`, in degrees of longitude and latitude. */
export type MapBounds = [number, number, number, number];

/** Returns whether a point is inside the area or on its edge. */
function pointInBounds(
  [west, south, east, north]: MapBounds,
  [x, y]: Position,
) {
  return x >= west && x <= east && y >= south && y <= north;
}

/**
 * Returns whether the segment from `a` to `b` has any point inside the area,
 * using Liang–Barsky clipping.
 */
function segmentInBounds(
  [west, south, east, north]: MapBounds,
  [x0, y0]: Position,
  [x1, y1]: Position,
) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let enter = 0;
  let leave = 1;
  for (const [p, q] of [
    [-dx, x0 - west],
    [dx, east - x0],
    [-dy, y0 - south],
    [dy, north - y0],
  ]) {
    if (p === 0) {
      if (q < 0) return false;
      continue;
    }
    const r = q / p;
    if (p < 0) {
      if (r > leave) return false;
      enter = Math.max(enter, r);
    } else {
      if (r < enter) return false;
      leave = Math.min(leave, r);
    }
  }
  return enter <= leave;
}

/** Returns whether any part of a line of points is inside the area. */
function pathInBounds(bounds: MapBounds, path: Position[]) {
  if (path.length === 1) return pointInBounds(bounds, path[0]);
  for (let i = 1; i < path.length; i++)
    if (segmentInBounds(bounds, path[i - 1], path[i])) return true;
  return false;
}

/** Returns whether a point is inside a closed ring, by ray casting. */
function ringContains(ring: Position[], [x, y]: Position) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

/**
 * Returns whether a polygon overlaps the area: an edge crosses it, or the
 * area lies wholly inside the polygon and outside its holes.
 */
function polygonInBounds(bounds: MapBounds, rings: Position[][]) {
  if (rings.some((ring) => pathInBounds(bounds, ring))) return true;
  const center = [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2];
  return (
    ringContains(rings[0], center) &&
    !rings.slice(1).some((hole) => ringContains(hole, center))
  );
}

/**
 * Returns whether any part of a geometry is inside a map area. A line or
 * polygon that only crosses the area counts, even if none of its points are
 * inside it.
 */
export function geometryInBounds(geometry: Geometry, bounds: MapBounds) {
  switch (geometry.type) {
    case "Point":
      return pointInBounds(bounds, geometry.coordinates);
    case "MultiPoint":
      return geometry.coordinates.some((point) => pointInBounds(bounds, point));
    case "LineString":
      return pathInBounds(bounds, geometry.coordinates);
    case "MultiLineString":
      return geometry.coordinates.some((line) => pathInBounds(bounds, line));
    case "Polygon":
      return polygonInBounds(bounds, geometry.coordinates);
    case "MultiPolygon":
      return geometry.coordinates.some((polygon) =>
        polygonInBounds(bounds, polygon),
      );
    case "GeometryCollection":
      return geometry.geometries.some((part) => geometryInBounds(part, bounds));
  }
}
