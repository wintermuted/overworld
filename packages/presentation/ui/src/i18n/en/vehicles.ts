/** The English text for vehicle trip progress. */
const vehicles = {
  followingTrip: "Following vehicle trip",
  busTrip: "Bus <id>{{id}}</id> · Trip <trip>{{trip}}</trip>",
  busTripNotReported: "Bus <id>{{id}}</id> · Trip not reported",
  trainTrip: "Train <id>{{id}}</id> · Trip <trip>{{trip}}</trip>",
  trainTripNotReported: "Train <id>{{id}}</id> · Trip not reported",
  destination: "To <destination>{{destination}}</destination>",
  mapView: "Following map view",
  northUp: "North-up",
  chaseView: "Chase view",
  chaseNote: "3D view follows reported headings, not continuous GPS.",
  chaseNoteNoHeading:
    "3D view follows reported headings, not continuous GPS. Heading unavailable; holding the last orientation.",
  status: {
    ended:
      "This vehicle is now serving another trip. Tracking this trip has ended.",
    waiting: "Waiting for a fresh vehicle position. Map following is paused.",
    scheduleBased:
      "Stop progress is schedule-based; live stop progress is unavailable.",
    lastKnown: "Showing the last reported trip progress.",
    nextStop: "Next stop: <stop>{{stop}}</stop>",
    nextStopId: "Next stop: Stop <id>{{id}}</id>",
    allPassed: "All reported stops have been passed.",
  },
  loading: "Loading trip legs...",
  errorTimedOut:
    "Trip progress timed out. Any displayed legs are from the last successful update.",
  errorFailed:
    "Trip progress could not be updated. Any displayed legs are from the last successful update.",
  retry: "Retry trip progress",
  noTrip: "This trip is no longer reported for the selected vehicle block.",
  partial: "Some stop names are unavailable; stop IDs are shown instead.",
  updated: "Trip progress updated <time>{{time}}</time>",
  earlierLegs_one: "{{count, number}} earlier leg",
  earlierLegs_other: "{{count, number}} earlier legs",
  earlierLegsScheduled_one: "{{count, number}} earlier leg (schedule-based)",
  earlierLegsScheduled_other: "{{count, number}} earlier legs (schedule-based)",
  noLegs: "No public stop-to-stop legs are available for this trip.",
  stopId: "Stop <id>{{id}}</id>",
  unnamedStop: "Name unavailable",
  lastEstimate: "Last estimate",
  timeNotReported: "Time not reported",
  dropOffOnly: "Drop-off only",
  stopStatus: "Stop status: <status>{{status}}</status>",
  leg: {
    canceled: "Canceled stop",
    passed: "Passed",
    passedLastReport: "Passed (last report)",
    scheduledPast: "Scheduled past",
    current: "Current leg",
    currentLastReport: "Current at last report",
    nextScheduled: "Next scheduled leg",
    upcoming: "Upcoming",
  },
};

export default vehicles;
