/** A position on the map, shaped like a browser `GeolocationPosition`. */
export interface Location {
  /** The position's coordinates. */
  coords: Coords;
}

/** A latitude and longitude. */
export interface Coords {
  /** The latitude, in degrees. */
  latitude: number;
  /** The longitude, in degrees. */
  longitude: number;
}

/** A direction of a route that serves a stop. */
export interface Direction {
  /** A description of the direction, such as `To Gresham`. */
  desc: string;
  /** The direction, `0` or `1`. */
  dir: number;
}

/** A route that serves a stop, from a TriMet stops request. */
export interface TrimetRoute {
  /** The route's name, such as `15-Belmont/NW 23rd`. */
  desc: string;
  /** The route number. */
  route: number;
  /** The kind of route, such as `B` for bus or `R` for rail. */
  type: string;
  /** The directions of the route that serve the stop. */
  dir: Direction[];
}

/** A stop from a TriMet stops request. */
export interface StopLocation {
  /** The stop's name, such as `SW 5th & Oak`. */
  desc: string;
  /** The direction of travel at the stop, such as `Westbound`. */
  dir: string;
  /** The stop's latitude, in degrees. */
  lat: number;
  /** The stop's longitude, in degrees. */
  lng: number;
  /** The stop's location ID, as the stops API sends it. Missing when the stop uses `id` instead. */
  locid?: number;
  /** The stop's location ID, when the response uses `id` rather than `locid`. */
  id?: number;
  /** The routes that serve the stop. Missing unless the request asks for routes. */
  route?: TrimetRoute[];
}

/** The result set of a TriMet stops request. */
export interface StopData {
  /** When TriMet answered the request, as TriMet formats it. */
  queryTime: string;
  /** The stops that match the request. */
  location: StopLocation[];
}

/** A trip in a vehicle's block, as sent in an arrival's `blockPosition`. */
export interface Trip {
  /** The trip's destination, such as `Gresham`. */
  desc: string;
  /** How far along the trip the stop of the arrival is, in feet from the start of the trip. */
  destDist: number;
  /** The direction of the route the trip runs in, `0` or `1`. */
  dir: number;
  /** The trip ID. */
  id: string;
  /** Whether the vehicle hasn't started this trip yet. */
  newTrip: boolean;
  /** The ID of the stop pattern the trip follows. */
  pattern: number;
  /** How far the vehicle has traveled along the trip, in feet. */
  progress: number;
  /** The route number. */
  route: number;
}
