import type { TrimetRoute } from "./routes";

/** A stop that a TriMet service alert affects. */
export interface Location {
  /** The stop's name, such as `SW 5th & Oak`. */
  desc: string;
  /** The direction of travel at the stop, such as `Westbound`. */
  dir: string;
  /** The stop's location ID. */
  id: number;
  /** The stop's latitude, in degrees. */
  lat: number;
  /** The stop's longitude, in degrees. */
  lng: number;
  /** Whether the alert means the stop has no service. */
  no_service_flag: boolean;
  /** TriMet's code for whether riders can board or get off at the stop, such as `E` for either. */
  passengerCode: string;
}

/** A TriMet service alert, such as a detour, closure or delay. */
export interface Alert {
  /** The routes the alert affects. Empty when the alert isn't tied to particular routes. */
  route: TrimetRoute[];
  /** A link to more information about the alert, or an empty string when there is none. */
  info_link_url: string;
  /** When the alert ends, in epoch milliseconds. `0` or missing when it has no planned end. */
  end: number;
  /** Whether the alert applies to the whole system rather than particular routes or stops. */
  system_wide_flag: boolean;
  /** The alert's ID. */
  id: number;
  /** A short headline for the alert. May be empty, in which case `desc` holds the text. */
  header_text: string;
  /** When the alert starts, in epoch milliseconds. */
  begin: number;
  /** The full text of the alert. */
  desc: string;
  /** The stops the alert affects. Missing or empty when the alert isn't tied to any stops. */
  location?: Location[];
}

/** The result set of a TriMet alerts request. */
export interface AlertsData {
  /** The alerts that match the request. */
  alert: Alert[];
  /** When TriMet answered the request, in epoch milliseconds. */
  queryTime: string;
}
