/** The English text for arrivals tables, stop predictions, departure pickers, arrival indicators and transit widgets. */
const transit = {
  arrivals: {
    label: "Arrivals",
    route: "Route",
    name: "Name",
    arrival: "Arrival",
    onTime: "On Time",
    estimatedScheduled: "Estimated / Scheduled",
    distance: "Distance",
    times:
      "<estimated>{{estimated}}</estimated> / <scheduled>{{scheduled}}</scheduled>",
    showMore_one: "Show {{count, number}} more arrival",
    showMore_other: "Show {{count, number}} more arrivals",
    showFirst_one: "Only show {{count, number}} arrival",
    showFirst_other: "Only show {{count, number}} arrivals",
  },
  countdown: {
    seconds: "{{seconds, number}}s",
    minutesSeconds: "{{minutes, number}}m {{seconds, number}}s",
  },
  early: {
    seconds: "{{seconds, number}}s early",
    minutesSeconds: "{{minutes, number}}m {{seconds, number}}s early",
  },
  late: {
    seconds: "{{seconds, number}}s late",
    minutesSeconds: "{{minutes, number}}m {{seconds, number}}s late",
  },
  onTime: "On time",
  busRoute: "<id>{{id}}</id> Bus",
  frequentService: "Frequent<br/>Service",
  stopPredictions: {
    title: "Stops",
    refresh: "Refresh",
    loading: "Loading stop predictions...",
    stopId: "({{id}})",
    time: "<time>{{time}}</time> {{kind}}",
    timeOnDay: "<time>{{time}}</time> <day>{{day}}</day> {{kind}}",
    lastReceived: "{{kind}} · Last received",
  },
  departures: {
    title: "Departures",
    empty: "No departures available.",
    estimated: "Estimated: <time>{{time}}</time>",
    scheduled: "Scheduled: <time>{{time}}</time>",
  },
  stopSelect: {
    placeholder: "Search stops or common places",
    noMatches:
      "No matches. Try a stop ID, stop name, route name, or common place.",
    savedStops: "Saved stops",
    commonPlaces: "Common places",
    otherStops: "Other stops",
    routes: "Routes:",
    stop: "{{name}} ({{id}})",
    savedStop: "{{saved}}: {{name}} ({{id}})",
    savedLabels: "{{first}} / {{second}}",
    withModes: "{{stop}}, {{modes}}",
    modes: {
      bus: "Bus",
      rail: "Rail",
      streetcar: "Streetcar",
      aerialTram: "Aerial tram",
    },
  },
};

export default transit;
