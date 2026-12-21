import {
  getAlertsByLocationId as requestStopAlerts,
  getAlertsByRouteId as requestRouteAlerts,
  getSystemAlerts as requestSystemAlerts,
} from "@overworld/trimet-client";
import { API_ID, BASE_URL } from "./constants";

const options = { baseUrl: BASE_URL, appId: API_ID };

/** Fetches the TriMet service alerts for a route, by route number. */
export function getAlertsByRouteId(id: number) {
  return requestRouteAlerts(id, options);
}

/** Fetches the TriMet service alerts for a stop, by stop location ID. */
export function getAlertsByLocationId(id: number) {
  return requestStopAlerts(id, options);
}

/** Fetches all current TriMet service alerts. */
export function getSystemAlerts() {
  return requestSystemAlerts(options);
}
