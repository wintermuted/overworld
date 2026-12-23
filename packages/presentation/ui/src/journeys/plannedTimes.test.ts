import type { TripPlannerItinerary } from "@overworld/trimet-client";
import { clockMinutes, plannedTimes } from "./plannedTimes";

/** Returns an itinerary with one transit leg between two TriMet times. */
function trip(start: string, end: string, date?: string): TripPlannerItinerary {
  return {
    date,
    startTime: start,
    endTime: end,
    legs: [{ mode: "Bus", startTime: start, endTime: end, partial: false }],
    partial: false,
  };
}

describe("plannedTimes", () => {
  it("reads TriMet's times on the itinerary's date in Pacific time", () => {
    expect(plannedTimes(trip("1:39 PM", "2:28 PM", "12/23/2026"))).toEqual({
      start: Date.parse("2026-12-23T13:39:00-08:00"),
      end: Date.parse("2026-12-23T14:28:00-08:00"),
      legs: [
        {
          start: Date.parse("2026-12-23T13:39:00-08:00"),
          end: Date.parse("2026-12-23T14:28:00-08:00"),
        },
      ],
    });
    expect(plannedTimes(trip("9:05 am", "13:10", "2026-07-04")).end).toBe(
      Date.parse("2026-07-04T13:10:00-07:00"),
    );
  });

  it("moves times after midnight to the next day", () => {
    const times = plannedTimes(trip("11:50 PM", "12:20 AM", "7/4/26"));
    expect(times.start).toBe(Date.parse("2026-07-04T23:50:00-07:00"));
    expect(times.end).toBe(Date.parse("2026-07-05T00:20:00-07:00"));
  });

  it("puts a trip without a date on the day nearest now", () => {
    expect(
      plannedTimes(trip("12:10 AM", "12:40 AM"), {
        now: Date.parse("2026-12-23T23:55:00-08:00"),
      }).start,
    ).toBe(Date.parse("2026-12-24T00:10:00-08:00"));
    expect(
      plannedTimes(trip("11:58 PM", "12:30 AM"), {
        now: Date.parse("2026-12-24T00:05:00-08:00"),
      }),
    ).toMatchObject({
      start: Date.parse("2026-12-23T23:58:00-08:00"),
      end: Date.parse("2026-12-24T00:30:00-08:00"),
    });
  });

  it("leaves out times it can't read", () => {
    expect(plannedTimes(trip("soon", "2:28 PM", "12/23/2026"))).toMatchObject({
      start: undefined,
      end: Date.parse("2026-12-23T14:28:00-08:00"),
    });
    expect(clockMinutes("13:39")).toBe(13 * 60 + 39);
    expect(clockMinutes("12:05 a.m.")).toBe(5);
    for (const text of ["13:05 PM", "24:00", "1:60", "", undefined]) {
      expect(clockMinutes(text)).toBeUndefined();
    }
  });
});
