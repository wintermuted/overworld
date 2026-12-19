import { Trip } from "./types";

/** A predicted or scheduled arrival of a TriMet vehicle at a stop. */
export interface Arrival {
  /** A unique ID for this arrival of this trip at this stop. */
  id: string;
  /** The location ID of the stop the vehicle arrives at. */
  locid: number;
  /** The direction of the route the vehicle travels in, `0` or `1`. */
  dir: number;
  /** How far the vehicle is from the stop, in feet. Missing when its position isn't known. */
  feet: number;
  /** The route number. */
  route: number;
  /** The scheduled arrival time, in epoch milliseconds. */
  scheduled: number;
  /**
   * How TriMet knows the arrival time.
   *
   * - `estimated`: `estimated` holds a real-time prediction.
   * - `scheduled`: only the schedule is known.
   * - `delayed`: the vehicle is delayed and has no estimate.
   * - `canceled`: the trip, or this stop on it, is canceled.
   * - `drop`: the trip was dropped from service.
   */
  status: string;
  /** The ID of the trip the vehicle runs. */
  tripID: string;
  /** The ID of the vehicle running the trip. Missing when no vehicle is assigned yet. */
  vehicleID: string;
  /** The ID of the block, the sequence of trips one vehicle runs, that the trip belongs to. */
  blockID: number;
  /** Whether the vehicle has started the trip. */
  departed: boolean;
  /** Whether a detour affects the trip. */
  detoured: boolean;
  /** The full text of the vehicle's destination sign. */
  fullSign: string;
  /** Whether the arrival is on a later trip than the one the vehicle is running now. */
  newTrip: boolean;
  /** The piece of the block, the part driven by one operator, that the trip belongs to. */
  piece: string;
  /** Whether riders can only get off, not board, at this stop. */
  dropOffOnly: boolean;
  /**
   * The vehicle's last reported position. TriMet sends it only for estimated arrivals when the
   * request asks for positions.
   */
  blockPosition: BlockPosition;
  /**
   * The predicted arrival time, in epoch milliseconds. Missing or `0` when there is no real-time
   * estimate, in which case `scheduled` is the best time known.
   */
  estimated: number;
  /** A short form of the vehicle's destination sign. */
  shortSign: string;
  /** Whether the vehicle is in traffic congestion. */
  inCongestion: boolean;
}

/** A stop in the result of a TriMet arrivals request. */
export interface ArrivalLocation {
  /** The stop's longitude, in degrees. */
  lng: number;
  /** TriMet's code for whether riders can board or get off at the stop, such as `E` for either. */
  passengerCode: string;
  /** The stop's location ID. */
  id: number;
  /** The direction of travel at the stop, such as `Westbound`. */
  dir: string;
  /** The stop's latitude, in degrees. */
  lat: number;
  /** The stop's name, such as `SW 5th & Oak`. */
  desc: string;
}

/** A detour that TriMet reports for the routes serving the requested stops. */
export interface Detour {
  /** A distance reported with the detour, in feet. */
  feet: number;
  /** The ID of the block the detour affects. */
  blockId: number;
  /** The route number the detour affects. */
  route: number;
}

/** The result set of a TriMet arrivals request. */
export interface ArrivalData {
  /** The detours that affect the requested stops. Empty when there are none. */
  detour: Detour[];
  /** The upcoming arrivals at the requested stops. */
  arrival: Arrival[];
  /** The requested stops. */
  location: ArrivalLocation[];
  /** When TriMet answered the request, in epoch milliseconds. */
  queryTime: string;
}

/** The last reported position of the vehicle running a block, as sent with an {@link Arrival}. */
export interface BlockPosition {
  /** When the position was reported, in epoch milliseconds. */
  at: number;
  /** The direction of the route the vehicle travels in, `0` or `1`. */
  direction: number;
  /** The vehicle's heading, in degrees clockwise from north. */
  heading: number;
  /** The block ID. */
  id: number;
  /** The location ID of the last stop the vehicle passed. */
  lastLocID: number;
  /** The sequence number of the last stop the vehicle passed on its trip. */
  lastStopSeq: number;
  /** The vehicle's latitude, in degrees. */
  lat: number;
  /** The vehicle's longitude, in degrees. */
  lng: number;
  /** Whether the vehicle hasn't started its current trip yet. */
  newTrip: boolean;
  /** The location ID of the next stop the vehicle reaches. */
  nextLocID: number;
  /** The sequence number of the next stop the vehicle reaches on its trip. */
  nextStopSeq: number;
  /** The route number. */
  routeNumber: number;
  /** A short form of the vehicle's destination sign. */
  signMessage: string;
  /** The full text of the vehicle's destination sign. */
  signMessageLong: string;
  /** The ID of the trip the vehicle is running. */
  tripID: string;
  /** The vehicle's ID. */
  vehicleID: number;
  /** The trips from the vehicle's current trip up to the trip of the arrival, in order. */
  trip: Trip[];
}
