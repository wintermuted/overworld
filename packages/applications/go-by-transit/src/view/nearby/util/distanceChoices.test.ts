import {
  nearestChoice,
  RADIUS_CHOICES,
  TRIP_DISTANCE_CHOICES,
} from "./distanceChoices";

describe("nearestChoice", () => {
  it("moves a radius to the nearest one offered when the units change", () => {
    expect(nearestChoice(1000, RADIUS_CHOICES.metric)).toBe(984);
    expect(nearestChoice(984, RADIUS_CHOICES.imperial)).toBe(1000);
    expect(nearestChoice(5000, RADIUS_CHOICES.metric)).toBe(4921);
    expect(nearestChoice(250, RADIUS_CHOICES.metric)).toBe(328);
  });

  it("moves a distance from a trip to the nearest one offered when the units change", () => {
    expect(nearestChoice(500, TRIP_DISTANCE_CHOICES.imperial)).toBe(457);
    expect(nearestChoice(457, TRIP_DISTANCE_CHOICES.metric)).toBe(500);
    expect(nearestChoice(1000, TRIP_DISTANCE_CHOICES.imperial)).toBe(914);
  });

  it("keeps a value that is already offered", () => {
    for (const choices of [
      ...Object.values(RADIUS_CHOICES),
      ...Object.values(TRIP_DISTANCE_CHOICES),
    ])
      for (const { value } of choices)
        expect(nearestChoice(value, choices)).toBe(value);
  });
});
