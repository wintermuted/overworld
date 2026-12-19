/** A stop on one direction of a route, from a TriMet route config request. */
export interface RouteDirectionStop {
  /** The stop's longitude, in degrees. */
  lng: number;
  /** Whether the stop is a timepoint, where vehicles wait to keep to the schedule. */
  tp: boolean;
  /** The direction of travel at the stop, such as `Westbound`. */
  dir: string;
  /** The stop's location ID. */
  locid: number;
  /** The stop's position in the direction's stop sequence. */
  seq: number;
  /** The stop's latitude, in degrees. */
  lat: number;
  /** The stop's name, such as `SW 5th & Oak`. */
  desc: string;
}

/** One direction of a route and its stops. */
export interface RouteStopDirection {
  /** The stops in this direction, in the order vehicles serve them. */
  stop: RouteDirectionStop[];
  /** The direction, `0` or `1`. */
  dir: number;
  /** A description of the direction, such as `To Gresham`. */
  desc: string;
}

/** A TriMet route from a route config request. */
export interface TrimetRoute {
  /** The route's color as a hex string, usually without the leading `#`. May be empty. */
  routeColor: string;
  /** The route number. */
  route: number;
  /** The route ID, the same as `route`. */
  id: number;
  /** The kind of route, such as `B` for bus or `R` for rail. */
  type: string;
  /** The route's directions. Empty unless the request asks for directions. */
  dir: RouteStopDirection[];
  /** The route's name, such as `15-Belmont/NW 23rd`. */
  desc: string;
  /** Where the route appears in TriMet's route lists. Lower numbers come first. */
  routeSortOrder: number;
}

/** The result set of a TriMet route config request. */
export interface RouteDataResultSet {
  /** The routes that match the request. */
  route: TrimetRoute[];
  /** The reason TriMet couldn't answer the request. Missing when the request succeeded. */
  errorMessage?: string;
}

/** The full response body of a TriMet route config request. */
export interface RouteData {
  /** The request's result set. */
  resultSet: RouteDataResultSet;
}
