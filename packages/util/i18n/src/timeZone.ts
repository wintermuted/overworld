/** Returns the device's IANA time zone, such as `America/New_York`. */
export function deviceTimeZone(): string {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * Returns a time zone's offset from UTC at an instant, so daylight saving time
 * is taken into account.
 *
 * @param timeZone - An IANA time zone, such as `America/Los_Angeles` or `UTC`.
 * @param at - The instant, in milliseconds since the Unix epoch.
 * @returns The offset in minutes, positive east of UTC, such as -420 for
 *   Pacific daylight time.
 */
export function timeZoneOffset(timeZone: string, at: number): number {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "longOffset",
  })
    .formatToParts(at)
    .find((part) => part.type === "timeZoneName")?.value;
  const match = /GMT([+-])(\d{2}):?(\d{2})?/.exec(name ?? "");
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3] ?? 0);
  return match[1] === "-" ? -minutes : minutes;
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
