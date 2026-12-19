/** A map area as `[west, south, east, north]`, in degrees of longitude and latitude. */
export type VehicleBounds = [number, number, number, number];

/** The last reported position of a TriMet vehicle, checked and cleaned up from the API. */
export interface VehiclePosition {
  /** The vehicle's ID. */
  id: string;
  /** Whether the vehicle is a bus or a train. */
  type: "bus" | "rail";
  /** The vehicle's longitude, in degrees. */
  longitude: number;
  /** The vehicle's latitude, in degrees. */
  latitude: number;
  /** When the position was reported, in epoch milliseconds. */
  time: number;
  /** When the position should no longer be shown, in epoch milliseconds. */
  expires: number;
  /** The heading in degrees clockwise from north, from `0` to below `360`. Missing when unknown. */
  bearing?: number;
  /** The route number the vehicle is running. Missing when unknown. */
  routeNumber?: number;
  /** The direction of the route, `0` or `1`. Missing when unknown. */
  direction?: number;
  /** The ID of the trip the vehicle is running. Missing when unknown. */
  tripId?: string;
  /** The ID of the block the vehicle is running. Missing when unknown. */
  blockId?: string;
  /** The text of the vehicle's destination sign. Missing when TriMet doesn't send one. */
  destination?: string;
  /** The route's color as `#rrggbb`. Missing when TriMet sends no valid color. */
  color?: string;
}

/** The vehicles in one TriMet vehicles response. */
export interface VehicleSnapshot {
  /** When TriMet answered the request, in epoch milliseconds on TriMet's clock. */
  queryTime: number;
  /** The valid vehicles, with at most one entry, the latest, for each vehicle ID. */
  vehicles: VehiclePosition[];
  /** The number of vehicle entries left out because they were invalid. */
  rejected: number;
}
