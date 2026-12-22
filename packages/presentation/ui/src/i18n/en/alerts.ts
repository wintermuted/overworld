/** The English text for alerts cards. */
const alerts = {
  alerts: "Alerts",
  routeAndStopAlerts: "Route & Stop Alerts",
  systemAlerts: "System Alerts",
  refresh: {
    idle: "Refresh",
    loading: "Refreshing...",
    retry: "Try again",
  },
  refreshFailed: "Could not refresh alerts. Showing the last received alerts.",
  loadFailed: "Could not load alerts. Try again.",
  stopLoadFailed: "Could not load alerts for this stop. Try again.",
  systemRefreshFailed:
    "Could not refresh system alerts. Showing the last received alerts.",
  systemLoadFailed: "Could not load system alerts. Try again.",
  noRouteOrStopAlerts: "No route or stop alerts right now.",
  noStopAlerts: "No active alerts for this stop.",
  noSystemAlerts: "No system alerts right now.",
  stopClosure: "Stop Closure",
  heading: "<id>{{id}}</id> - <text>{{text}}</text>",
  dateRange: "<start>{{start}}</start> to <end>{{end}}</end>",
  dateRangeNoEnd: "<start>{{start}}</start> to Unknown",
  starting: "Starting: <start>{{start}}</start>",
  noService: "<strong>No Service:</strong> <id>{{id}}</id>",
  systemAlert: "System Alert:",
  impactedRoutes: "Impacted Routes",
  impactedStops: "Impacted Stops",
  stopLocation: "<desc>{{desc}}</desc> - <dir>{{dir}}</dir>",
  moreInfo: "More Info",
  table: {
    closedStops: "Closed stops",
    affectedRoutes: "Affected routes",
    stopId: "Stop ID",
    routeId: "Route ID",
    description: "Desc",
    direction: "Direction",
  },
};

export default alerts;
