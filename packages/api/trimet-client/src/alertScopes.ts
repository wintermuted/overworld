import type { Alert } from "./interfaces/alertsData";

/**
 * Returns the alerts that apply to a route: system-wide alerts, alerts not tied to any route and
 * alerts that list the route.
 */
export function getAlertsForRoute(alerts: Alert[], routeId: number): Alert[] {
  return alerts.filter(
    (alert) =>
      alert.system_wide_flag ||
      !alert.route?.length ||
      alert.route.some((route) => route.route === routeId),
  );
}

/**
 * Returns the alerts that apply to a stop: system-wide alerts, alerts not tied to any stop and
 * alerts that list the stop's location ID.
 */
export function getAlertsForStop(alerts: Alert[], stopId: number): Alert[] {
  return alerts.filter(
    (alert) =>
      alert.system_wide_flag ||
      !alert.location?.length ||
      alert.location.some((location) => location.id === stopId),
  );
}
