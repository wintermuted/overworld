export { getMatchingStopTime, getTripTimes, reportedTime } from "@overworld/trimet-client";
export type { StopTime, TripTime } from "@overworld/trimet-client";

/** Formats a time as hour and minute in Portland time, such as "3:05 PM". */
export const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit"
});
/** Formats a date in Portland time, such as "Mon, Jan 5". */
export const dayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles", weekday: "short", month: "short", day: "numeric"
});
