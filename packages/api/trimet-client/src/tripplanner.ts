import type { TrimetClientOptions } from "./options";

/**
 * The start, end and cancellation signal of a trip to plan with {@link planTrip}.
 *
 * Each end needs a place, a coordinate or both:
 * - `fromPlace` / `toPlace`: a place name or address for TriMet to look up.
 * - `fromCoord` / `toCoord`: a position as `"longitude,latitude"` in decimal degrees, such as
 *   `"-122.68,45.52"`. See {@link parsePlannerCoordinates}.
 */
export type TripPlannerOptions = (
  | { fromPlace: string; fromCoord?: string }
  | { fromPlace?: string; fromCoord: string }
) &
  (
    | { toPlace: string; toCoord?: string }
    | { toPlace?: string; toCoord: string }
  ) & {
    /** Cancels the request when aborted. When left out, the request can't be canceled. */
    signal?: AbortSignal;
  };

/**
 * Parses a trip planner coordinate string.
 *
 * @param value - The coordinate as `"longitude,latitude"` in decimal degrees, such as
 *   `"-122.68,45.52"`. Whitespace around each number is allowed.
 * @returns The `[longitude, latitude]` pair, or `undefined` if `value` isn't two plain decimal
 *   numbers or either is out of range.
 */
export function parsePlannerCoordinates(
  value: string,
): [number, number] | undefined {
  const parts = value.split(",").map((part) => part.trim());
  if (
    parts.length !== 2 ||
    parts.some((part) => !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(part))
  ) {
    return undefined;
  }
  const [lon, lat] = parts.map(Number);
  if (Math.abs(lon) <= 180 && Math.abs(lat) <= 90) return [lon, lat];
}

/** A start or end point of a planned trip or leg. Fields TriMet omits are `undefined`. */
export interface TripPlannerLocation {
  /** The place's name or address. */
  description?: string;
  /** The TriMet stop ID, when the place is a stop. */
  stopId?: number;
  /** The stop's position in the route's stop order, when the place is a stop. */
  stopSequence?: number;
  /** The latitude, in decimal degrees. */
  lat?: number;
  /** The longitude, in decimal degrees. */
  lon?: number;
}

/** The transit route a trip plan leg rides. Fields TriMet omits are `undefined`. */
export interface TripPlannerRoute {
  /** The public route number, such as `"20"`. */
  number?: string;
  /** TriMet's internal numeric route ID. */
  internalNumber?: number;
  /** The route's display name. */
  name?: string;
  /** TriMet's key for the route. */
  key?: string;
  /** The direction of travel or destination shown for the route. */
  direction?: string;
  /** The ID of the vehicle block that runs the trip. */
  block?: number;
}

/** One walking or transit segment of a {@link TripPlannerItinerary}. */
export interface TripPlannerLeg {
  /** The leg's ID within the itinerary. `undefined` when TriMet omits it. */
  id?: string;
  /** How the leg is traveled, such as `"Walk"` or a transit mode. `undefined` when omitted. */
  mode?: string;
  /** The leg's place in the itinerary, as reported by TriMet. `undefined` when omitted. */
  order?: string;
  /** Where the leg starts. `undefined` when TriMet omits it. */
  from?: TripPlannerLocation;
  /** Where the leg ends. `undefined` when TriMet omits it. */
  to?: TripPlannerLocation;
  /** The route ridden on a transit leg. `undefined` for walking legs or when omitted. */
  route?: TripPlannerRoute;
  /** The direction of travel, such as walking directions. `undefined` when omitted. */
  direction?: string;
  /** The departure time, as the text TriMet returns. `undefined` when omitted. */
  startTime?: string;
  /** The arrival time, as the text TriMet returns. `undefined` when omitted. */
  endTime?: string;
  /** The leg's length in minutes. `undefined` when omitted or not a number. */
  duration?: number;
  /** The leg's distance in miles. `undefined` when omitted or not a number. */
  distance?: number;
  /** Whether the leg is missing a start or end name, or is a transit leg with no route. */
  partial: boolean;
}

/** One suggested way to make a trip, made of one or more legs. */
export interface TripPlannerItinerary {
  /** The itinerary's ID within the response. `undefined` when TriMet omits it. */
  id?: string;
  /** A summary of the routes the itinerary uses. `undefined` when omitted. */
  viaRoute?: string;
  /**
   * The day the itinerary runs, as the text TriMet returns, such as `"12/23/2026"`. Its times are
   * on this day in TriMet's time zone. `undefined` when omitted.
   */
  date?: string;
  /** The departure time, as the text TriMet returns. `undefined` when omitted. */
  startTime?: string;
  /** The arrival time, as the text TriMet returns. `undefined` when omitted. */
  endTime?: string;
  /** The trip's length in minutes. `undefined` when omitted or not a number. */
  duration?: number;
  /** The trip's distance in miles. `undefined` when omitted or not a number. */
  distance?: number;
  /** The number of transfers between vehicles. `undefined` when omitted or not a number. */
  numberOfTransfers?: number;
  /** The total walking time in minutes. `undefined` when omitted or not a number. */
  walkingTime?: number;
  /** The total time on board vehicles in minutes. `undefined` when omitted or not a number. */
  transitTime?: number;
  /** The total waiting time in minutes. `undefined` when omitted or not a number. */
  waitingTime?: number;
  /** The regular adult fare in dollars. `undefined` when omitted or not a number. */
  fare?: number;
  /** The legs of the trip, in travel order. */
  legs: TripPlannerLeg[];
  /** Whether the itinerary lacks times or legs, or any of its legs is partial. */
  partial: boolean;
}

/** The parsed result of a TriMet trip planner request. */
export interface TripPlannerResponse {
  /** Whether TriMet reported that it planned the trip. */
  success: boolean;
  /** The start of the trip as TriMet resolved it. `undefined` when omitted. */
  from?: TripPlannerLocation;
  /** The end of the trip as TriMet resolved it. `undefined` when omitted. */
  to?: TripPlannerLocation;
  /** The suggested itineraries. Empty when TriMet found none. */
  itineraries: TripPlannerItinerary[];
  /** TriMet's explanation of why planning failed. `undefined` when there is no error. */
  errorMessage?: string;
  /** Whether any itinerary is partial. */
  partial: boolean;
}

/** Returns the first child element with a local name, or `undefined` if there is none. */
function child(parent: Element, name: string): Element | undefined {
  return Array.from(parent.children).find(
    (element) => element.localName === name,
  );
}

/** Returns the trimmed text of a child element, or `undefined` if it is missing or blank. */
function text(parent: Element, name: string): string | undefined {
  const value = child(parent, name)?.textContent?.trim();
  return value || undefined;
}

/** Parses a number, returning `undefined` for missing, blank or non-finite values. */
function numberValue(value?: string): number | undefined {
  if (value === undefined || value.trim() === "") {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** Returns the number in a child element, or `undefined` if it is missing or not a number. */
function numberText(parent: Element, name: string): number | undefined {
  return numberValue(text(parent, name));
}

/** Parses a location element, or returns `undefined` when there is no element. */
function parseLocation(element?: Element): TripPlannerLocation | undefined {
  if (!element) {
    return undefined;
  }
  const position = child(element, "pos");
  return {
    description: text(element, "description"),
    stopId: numberText(element, "stopId"),
    stopSequence: numberText(element, "stopSequence"),
    lat: position && numberText(position, "lat"),
    lon: position && numberText(position, "lon"),
  };
}

/** Parses a `leg` element of an itinerary. */
function parseLeg(element: Element): TripPlannerLeg {
  const timeDistance = child(element, "time-distance");
  const from = parseLocation(child(element, "from"));
  const to = parseLocation(child(element, "to"));
  const routeElement = child(element, "route");
  const route = routeElement
    ? {
        number: text(routeElement, "number"),
        internalNumber: numberText(routeElement, "internalNumber"),
        name: text(routeElement, "name"),
        key: text(routeElement, "key"),
        direction: text(routeElement, "direction"),
        block: numberText(routeElement, "block"),
      }
    : undefined;
  const mode = element.getAttribute("mode") || undefined;

  return {
    id: element.getAttribute("id") || undefined,
    mode,
    order: element.getAttribute("order") || undefined,
    from,
    to,
    route,
    direction: text(element, "direction"),
    startTime: timeDistance && text(timeDistance, "startTime"),
    endTime: timeDistance && text(timeDistance, "endTime"),
    duration: timeDistance && numberText(timeDistance, "duration"),
    distance: timeDistance && numberText(timeDistance, "distance"),
    partial:
      !from?.description ||
      !to?.description ||
      (!!mode && mode !== "Walk" && !route),
  };
}

/** Parses an `itinerary` element and its legs. */
function parseItinerary(element: Element): TripPlannerItinerary {
  const timeDistance = child(element, "time-distance");
  const fare = child(element, "fare");
  const legs = Array.from(element.children)
    .filter((childElement) => childElement.localName === "leg")
    .map(parseLeg);

  return {
    id: element.getAttribute("id") || undefined,
    viaRoute: element.getAttribute("viaRoute") || undefined,
    date: timeDistance && text(timeDistance, "date"),
    startTime: timeDistance && text(timeDistance, "startTime"),
    endTime: timeDistance && text(timeDistance, "endTime"),
    duration: timeDistance && numberText(timeDistance, "duration"),
    distance: timeDistance && numberText(timeDistance, "distance"),
    numberOfTransfers:
      timeDistance && numberText(timeDistance, "numberOfTransfers"),
    walkingTime: timeDistance && numberText(timeDistance, "walkingTime"),
    transitTime: timeDistance && numberText(timeDistance, "transitTime"),
    waitingTime: timeDistance && numberText(timeDistance, "waitingTime"),
    fare: fare && numberText(fare, "regular"),
    legs,
    partial:
      !timeDistance ||
      !text(timeDistance, "startTime") ||
      !text(timeDistance, "endTime") ||
      legs.length === 0 ||
      legs.some((leg) => leg.partial),
  };
}

/**
 * Parses the XML body of a TriMet trip planner response.
 *
 * Missing or malformed fields become `undefined` and mark the affected legs and itineraries as
 * partial rather than failing the whole response.
 *
 * @throws `Error` if `xml` isn't well-formed XML or its root element isn't `response`.
 */
export function parseTripPlannerResponse(xml: string): TripPlannerResponse {
  const document = new DOMParser().parseFromString(xml, "application/xml");
  if (
    document.getElementsByTagName("parsererror").length > 0 ||
    document.documentElement.localName !== "response"
  ) {
    throw new Error("TriMet returned an unreadable trip-planner response.");
  }

  const root = document.documentElement;
  const itinerariesElement = child(root, "itineraries");
  const itineraries = itinerariesElement
    ? Array.from(itinerariesElement.children)
        .filter((element) => element.localName === "itinerary")
        .map(parseItinerary)
    : [];
  const error = child(root, "error");
  const errorMessage = error && text(error, "message");

  return {
    success: root.getAttribute("success") === "true",
    from: parseLocation(child(root, "from")),
    to: parseLocation(child(root, "to")),
    itineraries,
    errorMessage,
    partial: itineraries.some((itinerary) => itinerary.partial),
  };
}

/**
 * Plans a trip with the TriMet trip planner API, asking for up to six itineraries.
 *
 * Makes a network request to `V1/trips/tripplanner` under the client's `baseUrl`.
 *
 * @returns A promise for the parsed response. Check `success` and `errorMessage`, because TriMet
 *   reports planning failures in a successful HTTP response.
 * @throws `Error` if the HTTP response is not successful.
 */
export async function planTrip(
  { fromPlace, toPlace, fromCoord, toCoord, signal }: TripPlannerOptions,
  { baseUrl, appId }: Pick<TrimetClientOptions, "baseUrl" | "appId">,
): Promise<TripPlannerResponse> {
  const url = new URL("V1/trips/tripplanner", baseUrl);
  if (fromPlace) url.searchParams.set("fromPlace", fromPlace);
  if (toPlace) url.searchParams.set("toPlace", toPlace);
  if (fromCoord) url.searchParams.set("fromCoord", fromCoord);
  if (toCoord) url.searchParams.set("toCoord", toCoord);
  url.searchParams.set("format", "xml");
  url.searchParams.set("appID", appId);
  // TriMet spells this parameter "Intineraries" in its documentation and examples.
  url.searchParams.set("maxIntineraries", "6");

  const response = await fetch(url.toString(), { signal });
  if (!response.ok) {
    throw new Error(
      `TriMet trip planning failed (${response.status} ${response.statusText}).`,
    );
  }

  return parseTripPlannerResponse(await response.text());
}
