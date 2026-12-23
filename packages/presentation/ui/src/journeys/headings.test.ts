import { headingName } from "./headings";
import type { UiTranslate } from "../timeUtils";

const t = ((key: string) => `[${key}]`) as unknown as UiTranslate;

describe("headingName", () => {
  it.each([
    ["north", "1", "north"],
    ["south", "2", "south"],
    ["east", "3", "east"],
    ["west", "4", "west"],
    ["sw", "5", "southwest"],
    ["se", "6", "southeast"],
    ["nw", "7", "northwest"],
    ["ne", "8", "northeast"],
    ["in", "9", "inbound"],
    ["out", "10", "outbound"],
    ["circ", "11", "circular"],
    ["clockwise", "13", "clockwise"],
    ["counterClock", "14", "counterclockwise"],
  ])("names %s and its code %s from the catalog", (value, code, key) => {
    expect(headingName(t, value)).toBe(`[journeys.headings.${key}]`);
    expect(headingName(t, code)).toBe(`[journeys.headings.${key}]`);
  });

  it("ignores case and surrounding space", () => {
    expect(headingName(t, " West ")).toBe("[journeys.headings.west]");
  });

  it("has no phrase for a direction the route's destination or name gives", () => {
    for (const value of ["dest", "12", "name", "15"]) {
      expect(headingName(t, value)).toBeNull();
    }
  });

  it("leaves a value the catalog doesn't know to the caller", () => {
    expect(headingName(t, "Downtown")).toBeUndefined();
    expect(headingName(t, "16")).toBeUndefined();
  });
});
