import { popupPanOffset } from "./popupFit";

const size = { width: 800, height: 400 };

describe("popupPanOffset", () => {
  it("doesn't pan when the box is inside the map", () => {
    expect(
      popupPanOffset({ left: 100, top: 50, right: 380, bottom: 300 }, size, 8),
    ).toEqual([0, 0]);
  });

  it("pans up just enough to show a box that runs off the bottom", () => {
    expect(
      popupPanOffset({ left: 100, top: 200, right: 380, bottom: 520 }, size, 8),
    ).toEqual([0, 128]);
  });

  it("pans down to show a box that runs off the top", () => {
    expect(
      popupPanOffset({ left: 100, top: -40, right: 380, bottom: 200 }, size, 8),
    ).toEqual([0, -48]);
  });

  it("pans sideways to show a box that runs off either side", () => {
    expect(
      popupPanOffset({ left: 600, top: 50, right: 880, bottom: 300 }, size, 8),
    ).toEqual([88, 0]);
    expect(
      popupPanOffset({ left: -30, top: 50, right: 250, bottom: 300 }, size, 8),
    ).toEqual([-38, 0]);
  });

  it("keeps the top in view when the box is taller than the map", () => {
    expect(
      popupPanOffset({ left: 100, top: 200, right: 380, bottom: 700 }, size, 8),
    ).toEqual([0, 192]);
    expect(
      popupPanOffset({ left: 100, top: -50, right: 380, bottom: 450 }, size, 8),
    ).toEqual([0, -58]);
  });
});
