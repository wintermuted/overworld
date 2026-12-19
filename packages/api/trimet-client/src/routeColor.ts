/**
 * Returns a route color as `#rrggbb`, with or without a leading `#` in the input.
 *
 * @returns The color, or `undefined` if the value isn't a six-digit hex color.
 */
export function normalizeRouteColor(value: unknown): string | undefined {
  const hex = typeof value === "string" ? value.replace(/^#/, "") : "";
  return /^[\da-f]{6}$/i.test(hex) ? `#${hex}` : undefined;
}
