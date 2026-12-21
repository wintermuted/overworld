/** The English text for arrivals tables, stop predictions, departure pickers, arrival indicators and transit widgets. */
const transit = {
  arrivals: {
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
    loading: "Loading...",
    results_one: "{{count, number}} result available",
    results_other: "{{count, number}} results available",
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
    aria: {
      guidanceMenu:
        "Use Up and Down to choose options, press Enter to select the currently focused option, press Escape to exit the menu.",
      guidanceMenuTab:
        "Use Up and Down to choose options, press Enter to select the currently focused option, press Escape to exit the menu, press Tab to select the option and exit the menu.",
      guidanceInput:
        "Select is focused, type to refine list, press Down to open the menu.",
      guidanceValue:
        "Use left and right to toggle between focused values, press Backspace to remove the currently focused value.",
      deselected: "option {{label}}, deselected.",
      cleared: "All selected options have been cleared.",
      selectedInitially_one: "option {{labels}}, selected.",
      selectedInitially_other: "options {{labels}}, selected.",
      selected: "option {{label}}, selected.",
      disabled: "option {{label}} is disabled. Select another option.",
      focusedValue:
        "value {{label}} focused, {{index, number}} of {{total, number}}.",
      focused: "{{label}}, {{index, number}} of {{total, number}}.",
      focusedSelected:
        "{{label}} selected, {{index, number}} of {{total, number}}.",
      focusedDisabled:
        "{{label}} disabled, {{index, number}} of {{total, number}}.",
      focusedSelectedDisabled:
        "{{label}} selected disabled, {{index, number}} of {{total, number}}.",
      filtered: "{{results}} for search term {{term}}.",
      unfiltered: "{{results}}.",
    },
  },
};

export default transit;
