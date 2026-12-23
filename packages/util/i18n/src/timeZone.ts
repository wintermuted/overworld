/** Returns the device's IANA time zone, such as `America/New_York`. */
export function deviceTimeZone(): string {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * The wall-clock fields {@link timeZoneOffset} reads, as numbers in the
 * Gregorian calendar with Latin digits and a 0–23 hour, which read the same in
 * every language.
 */
const WALL_CLOCK: Intl.DateTimeFormatOptions = {
  calendar: "gregory",
  numberingSystem: "latn",
  hourCycle: "h23",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
};

/**
 * Returns a time zone's offset from UTC at an instant, so daylight saving time
 * is taken into account.
 *
 * @param timeZone - An IANA time zone, such as `America/Los_Angeles` or `UTC`.
 * @param at - The instant, in milliseconds since the Unix epoch.
 * @returns The offset in whole minutes, positive east of UTC, such as -420 for
 *   Pacific daylight time.
 */
export function timeZoneOffset(timeZone: string, at: number): number {
  // The offset is the zone's wall-clock time minus UTC. Its fields are typed
  // numbers that don't depend on a language, so the locale is `und`, BCP 47's
  // undetermined language, rather than the reader's or a hard-coded one.
  const parts = new Intl.DateTimeFormat("und", {
    ...WALL_CLOCK,
    timeZone,
  }).formatToParts(at);
  const field = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  // setUTCFullYear, unlike Date.UTC, keeps years 0 to 99 as they are.
  const wallClock = new Date(0);
  wallClock.setUTCFullYear(field("year"), field("month") - 1, field("day"));
  wallClock.setUTCHours(field("hour"), field("minute"), field("second"));
  const minutes = Math.trunc(
    (wallClock.getTime() - Math.floor(at / 1000) * 1000) / 60_000,
  );
  return Number.isNaN(minutes) ? 0 : minutes;
}

/**
 * Returns whether a time shown in one zone would read differently on the
 * device's clock, so it needs its zone labelled. It compares the two zones'
 * UTC offsets at that instant, not their names, so a device in another zone
 * with the same offset sees no label, and one whose offset only matches part
 * of the year sees it only when the offsets differ.
 *
 * @param timeZone - The IANA time zone the time is shown in.
 * @param at - The instant, in milliseconds since the Unix epoch.
 * @param device - The device's IANA time zone. Defaults to
 *   {@link deviceTimeZone}.
 */
export function needsTimeZoneLabel(
  timeZone: string,
  at: number,
  device: string = deviceTimeZone(),
): boolean {
  return timeZoneOffset(timeZone, at) !== timeZoneOffset(device, at);
}
