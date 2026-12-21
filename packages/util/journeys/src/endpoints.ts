/** A trip planner endpoint: a stop, a place name or a coordinate string. */
type Endpoint =
  | { kind: "stop"; stop: { locid: number } }
  | { kind: "place" | "coord"; value: string };

/** A stop that can be looked up by its location ID, name or aliases. */
interface StopReference {
  /** The stop's location ID. */
  locid: number;
  /** The stop's name. */
  desc: string;
  /** Other names the stop can be looked up by. */
  aliases: readonly string[];
}

/**
 * Returns the text that identifies an endpoint in a trip planner request: the
 * stop's location ID, or the place or coordinate value.
 */
export function endpointLabelForRequest(endpoint: Endpoint) {
  return endpoint.kind === "stop"
    ? String(endpoint.stop.locid)
    : endpoint.value;
}

/**
 * Returns whether two endpoints are of the same kind and have the same
 * request text, ignoring case.
 */
export function sameEndpoint(from: Endpoint, to: Endpoint) {
  return (
    from.kind === to.kind &&
    endpointLabelForRequest(from).toLowerCase() ===
      endpointLabelForRequest(to).toLowerCase()
  );
}

/**
 * Finds the stops that match a location ID, or a name or alias, ignoring case
 * and surrounding whitespace.
 *
 * @param stops - The stops to search.
 * @param reference - A location ID made of digits only, or a stop name or
 *   alias that must match exactly.
 * @returns The matching stops, and `stop` when exactly one matched. Both are
 *   empty when `reference` is blank.
 */
export function resolveStopReference<T extends StopReference>(
  stops: readonly T[],
  reference: string,
): { matches: T[]; stop?: T } {
  const query = reference.trim().toLowerCase();
  if (!query) {
    return { matches: [] };
  }
  if (/^\d+$/.test(query)) {
    const stop = stops.find((item) => item.locid === Number(query));
    return { matches: stop ? [stop] : [], stop };
  }

  const matches = stops.filter(
    (stop) =>
      stop.desc.toLowerCase() === query ||
      stop.aliases.some((alias) => alias.toLowerCase() === query),
  );
  return { matches, stop: matches.length === 1 ? matches[0] : undefined };
}
