import { formatDistance, measurementSystem } from "./distance";
import { createFormatters } from "./formatters";
import { needsTimeZoneLabel, timeZoneOffset } from "./timeZone";

describe("measurementSystem", () => {
  it.each([
    ["en", "imperial"],
    ["en-US", "imperial"],
    ["es-US", "imperial"],
    ["en-GB", "metric"],
    ["fr-CA", "metric"],
    ["de", "metric"],
    ["not a language", "metric"],
  ])("uses the region of %s", (language, expected) => {
    expect(measurementSystem(language)).toBe(expected);
  });
});

describe("formatDistance", () => {
  it.each([
    ["en-US", 259.08, "850 ft"],
    ["en-US", 304.5, "999 ft"],
    ["en-US", 1931.2, "1.2 mi"],
    ["en-GB", 250.4, "250 m"],
    ["en-GB", 3400, "3.4 km"],
    ["de", 3400, "3,4 km"],
    ["en-GB", -5, "0 m"],
  ])("formats a distance for %s", (language, meters, expected) => {
    expect(formatDistance(meters, language)).toBe(expected);
  });

  it("is available on the cached formatters", () => {
    expect(createFormatters("en-GB").formatDistance(1500)).toBe("1.5 km");
  });
});

describe("time zone labels", () => {
  const winter = Date.UTC(2024, 0, 15, 20, 5);
  const summer = Date.UTC(2024, 6, 15, 19, 5);

  it("reads a zone's offset at the instant", () => {
    expect(timeZoneOffset("America/Los_Angeles", winter)).toBe(-480);
    expect(timeZoneOffset("America/Los_Angeles", summer)).toBe(-420);
    expect(timeZoneOffset("Asia/Kolkata", winter)).toBe(330);
    expect(timeZoneOffset("UTC", winter)).toBe(0);
  });

  it("labels a time for a device in another zone", () => {
    expect(
      needsTimeZoneLabel("America/Los_Angeles", winter, "America/New_York"),
    ).toBe(true);
  });

  it("leaves a time unlabelled for a device on the same offset", () => {
    expect(
      needsTimeZoneLabel("America/Los_Angeles", winter, "America/Vancouver"),
    ).toBe(false);
    expect(
      needsTimeZoneLabel("America/Los_Angeles", winter, "America/Los_Angeles"),
    ).toBe(false);
  });

  it("compares offsets at the instant, across daylight saving time", () => {
    expect(
      needsTimeZoneLabel("America/Los_Angeles", summer, "America/Phoenix"),
    ).toBe(false);
    expect(
      needsTimeZoneLabel("America/Los_Angeles", winter, "America/Phoenix"),
    ).toBe(true);
  });
});
