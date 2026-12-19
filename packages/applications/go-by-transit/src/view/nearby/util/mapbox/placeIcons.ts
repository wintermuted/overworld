import type { PlaceCategory } from "@overworld/places/catalog";
import {
  createPlaceIconImage as createImage,
  createPlaceIconElement as createElement,
  placeIconDefinition as definition,
} from "@overworld/maps/places";

/** Returns the Font Awesome icon for a place category. */
export function placeIconDefinition(category: PlaceCategory) {
  return definition(category);
}

/** Draws a place category's icon as a 48 by 48 pixel image for map layers. */
export function createPlaceIconImage(category: PlaceCategory): ImageData {
  return createImage(category);
}

/** Creates an SVG element showing a place category's icon. */
export function createPlaceIconElement(category: PlaceCategory): SVGSVGElement {
  return createElement(category);
}
