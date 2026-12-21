/** The English text for the line lists and a line's page. */
const lines = {
  serviceNav: {
    label: "Transit services",
    all: "All",
    bus: "Bus",
  },
  breadcrumb: {
    label: "Breadcrumb",
    lines: "Lines",
  },
  allLines: {
    max: "<brand>{{brand}}</brand> Light Rail",
    wes: "<brand>{{brand}}</brand> Commuter Rail",
    bus: "Bus",
  },
  busLines: {
    schedule: "Schedule",
    service:
      "Some lines offer <strong>Frequent Service</strong>, others provide <strong>24-hour Service</strong> all days of the week.",
  },
  lineDetail: {
    unavailable: "This route is no longer available.",
    loadFailed: "Unable to load this route. Please try again.",
  },
  scheduleCard: {
    title: "Schedule",
    hours:
      "<strong>Hours of Operation:</strong> <time>{{start}}</time> - <time>{{end}}</time>",
    connections: "Connections:",
    areasServed: "Areas served:",
  },
  mapCard: {
    title: "Map",
    placeholder: "Map goes here",
  },
  stopsCard: {
    title: "Stops",
    stopId: "Stop ID",
    name: "Name",
    direction: "Direction",
    alerts: "Alerts",
    hasAlerts: "Alerts",
    scrollableTable: "Scrollable table",
  },
};

export default lines;
