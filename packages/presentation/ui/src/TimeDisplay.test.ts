import {
  formatDisplayDate,
  formatDisplayDay,
  formatDisplayTime,
  localeTimeFormat,
} from "./TimeDisplay";

const pacific = { deviceTimeZone: "America/Los_Angeles" };

describe("time display formatting", () => {
  it("shows transit times in the agency's time zone by default", () => {
    expect(
      formatDisplayTime(
        Date.UTC(2024, 0, 15, 20, 5),
        "12h",
        "default",
        pacific,
      ),
    ).toBe("12:05 PM");
    expect(
      formatDisplayTime(Date.UTC(2024, 0, 15, 20, 5), "24h", "utc", {
        deviceTimeZone: "UTC",
      }),
    ).toBe("20:05");
  });

  it("labels the zone for a device on another UTC offset", () => {
    expect(
      formatDisplayTime(Date.UTC(2024, 0, 15, 20, 5), "12h", "default", {
        deviceTimeZone: "America/New_York",
      }),
    ).toBe("12:05 PM PST");
    expect(
      formatDisplayTime(Date.UTC(2024, 0, 15, 20, 5), "24h", "utc", pacific),
    ).toBe("20:05 UTC");
  });

  it("leaves the zone off for a device in another zone on the same offset", () => {
    expect(
      formatDisplayTime(Date.UTC(2024, 0, 15, 20, 5), "12h", "default", {
        deviceTimeZone: "America/Vancouver",
      }),
    ).toBe("12:05 PM");
    expect(
      formatDisplayTime(Date.UTC(2024, 6, 15, 19, 5), "12h", "default", {
        deviceTimeZone: "America/Phoenix",
      }),
    ).toBe("12:05 PM");
    expect(
      formatDisplayTime(Date.UTC(2024, 0, 15, 19, 5), "12h", "default", {
        deviceTimeZone: "America/Phoenix",
      }),
    ).toBe("11:05 AM PST");
  });

  it("shows the device's own time without a label", () => {
    expect(
      formatDisplayTime(Date.UTC(2024, 0, 15, 20, 5), "24h", "local", {
        deviceTimeZone: "Europe/Berlin",
      }),
    ).toBe("21:05");
  });

  it("formats DST transitions as instants in the agency's time zone", () => {
    const beforeJump = Date.UTC(2024, 2, 10, 9, 30);
    const afterJump = Date.UTC(2024, 2, 10, 10, 30);
    expect(formatDisplayTime(beforeJump, "24h", "default", pacific)).toBe(
      "01:30",
    );
    expect(formatDisplayTime(afterJump, "24h", "default", pacific)).toBe(
      "03:30",
    );
  });

  it("formats for the active language", () => {
    const options = { ...pacific, locale: "de" };
    expect(
      formatDisplayTime(
        Date.UTC(2024, 0, 15, 20, 5),
        "24h",
        "default",
        options,
      ),
    ).toBe("12:05");
    expect(
      formatDisplayDay(Date.UTC(2024, 0, 15, 20, 5), "default", options),
    ).toBe("Mo., 15. Jan.");
    expect(localeTimeFormat("en")).toBe("12h");
    expect(localeTimeFormat("de")).toBe("24h");
  });

  it("uses the chosen timezone for date-boundary labels", () => {
    const timestamp = Date.UTC(2024, 0, 1, 0, 30);
    expect(formatDisplayDay(timestamp, "default")).toBe("Sun, Dec 31");
    expect(formatDisplayDay(timestamp, "utc")).toBe("Mon, Jan 1");
    expect(formatDisplayDate(timestamp, "default")).toBe("12/31/23");
    expect(formatDisplayDate(timestamp, "utc")).toBe("01/01/24");
  });

  it.each([0, -1, NaN, Infinity])(
    "returns null for an invalid time (%s)",
    (time) => {
      expect(formatDisplayTime(time, "12h", "default")).toBeNull();
      expect(formatDisplayDay(time, "default")).toBeNull();
      expect(formatDisplayDate(time, "default")).toBeNull();
    },
  );
});
