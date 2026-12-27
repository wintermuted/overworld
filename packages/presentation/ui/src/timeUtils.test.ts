import i18next from "i18next";
import { vi } from "vitest";
import {
  getNormalizedTimeDifference,
  getTimeDifferenceInMinutes,
  getTimeUntilArrival,
} from "./timeUtils";

describe("native arrival time helpers", () => {
  const now = Date.parse("2026-11-22T12:00:00Z");
  const t = i18next.getFixedT("en", "ui");

  it.each([
    [59999, 0],
    [-59999, 0],
    [60000, 1],
    [-60000, -1],
    [119999, 1],
    [-119999, -1],
  ])(
    "truncates signed minute differences toward zero (%s)",
    (difference, expected) => {
      expect(getTimeDifferenceInMinutes(now + difference, now)).toBe(expected);
    },
  );

  it.each([
    [500, "0 min"],
    [59999, "0 min"],
    [60000, "1 min"],
    [3599999, "59 min"],
    [3600000, "1 hr"],
    [5400000, "1.5 hrs"],
    [0, "Due"],
    [-60000, "Due"],
  ])("formats countdowns using elapsed time (%s)", (difference, expected) => {
    expect(getNormalizedTimeDifference(now + difference, now, t)).toBe(
      expected,
    );
  });

  it("formats countdowns in the active language", () => {
    // The pseudo-locales mark each interpolated value with invisible tag
    // characters, U+E007B before it and U+E007D after it.
    expect(
      getNormalizedTimeDifference(
        now + 5400000,
        now,
        i18next.getFixedT("en-XA", "ui"),
      ),
    ).toContain("\u{E007B}1.5\u{E007D} ");
    expect(
      getNormalizedTimeDifference(
        now + 5400000,
        now,
        i18next.getFixedT("en-XA", "ui"),
      ),
    ).not.toBe("1.5 hrs");
  });

  it("measures elapsed minutes across the daylight-saving clock change", () => {
    const before = Date.parse("2026-11-01T01:30:00-07:00");
    const after = Date.parse("2026-11-01T01:30:00-08:00");
    expect(getTimeDifferenceInMinutes(after, before)).toBe(60);
    expect(getNormalizedTimeDifference(after, before, t)).toBe("1 hr");
  });

  it.each([undefined, NaN, Infinity, 0, -1])(
    "reports invalid times explicitly (%s)",
    (time) => {
      expect(getTimeDifferenceInMinutes(time, now)).toBeNull();
      expect(getTimeDifferenceInMinutes(now, time)).toBeNull();
      expect(getNormalizedTimeDifference(time, now, t)).toBe(
        "Time unavailable",
      );
      expect(getNormalizedTimeDifference(now, time, t)).toBe(
        "Time unavailable",
      );
    },
  );

  it("uses current time and falls back only when the estimate is unavailable", () => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    try {
      expect(getTimeUntilArrival(now + 120000, now + 60000, t)).toBe("2 min");
      for (const estimate of [undefined, 0, NaN, Infinity]) {
        expect(getTimeUntilArrival(estimate, now + 60000, t)).toBe("1 min");
      }
      expect(getTimeUntilArrival(now - 60000, now + 60000, t)).toBe("Due");
      expect(getTimeUntilArrival(undefined, undefined, t)).toBe(
        "Time unavailable",
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
