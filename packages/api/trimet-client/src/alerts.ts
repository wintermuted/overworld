import type { AlertsData } from "./interfaces/alertsData";
import type { TrimetClientOptions } from "./options";
import { getTrimetData } from "./util";

/** The client options an alerts request needs. */
type AlertRequestOptions = Pick<TrimetClientOptions, "baseUrl" | "appId">;

/**
 * Fetches the TriMet service alerts in a scope.
 *
 * The scope is a URL path that narrows the alerts, ending with `/`, such as `route/15/`. Leave it
 * out to request the alerts for the whole system.
 *
 * @returns The alerts result set.
 */
function requestAlerts({ baseUrl, appId }: AlertRequestOptions, scope = "") {
  return getTrimetData<AlertsData>(
    `${baseUrl}v2/alerts/json/true/${scope}appID/${appId}`,
  );
}

/** Fetches the TriMet service alerts for a route number. */
export function getAlertsByRouteId(id: number, options: AlertRequestOptions) {
  return requestAlerts(options, `route/${id}/`);
}

/** Fetches the TriMet service alerts for a stop location ID. */
export function getAlertsByLocationId(
  id: number,
  options: AlertRequestOptions,
) {
  return requestAlerts(options, `locIDs/${id}/`);
}

/** Fetches all current TriMet service alerts. */
export function getSystemAlerts(options: AlertRequestOptions) {
  return requestAlerts(options);
}
