import i18next from "i18next";
import { PLACE_CATEGORIES } from "@overworld/places/catalog";
import { placeClusterTitle } from "./placeLabels";

describe("place cluster titles", () => {
  it("come from the catalog for every category, with the count in the message", () => {
    const pseudo = i18next.getFixedT("en-XA");
    for (const category of PLACE_CATEGORIES) {
      const title = placeClusterTitle(pseudo, category, 3);
      expect(title).toContain("3");
      expect(title, category).not.toMatch(/[A-Za-z]/);
    }
    const english = i18next.getFixedT("en");
    expect(placeClusterTitle(english, "csa-pickup", 1)).toBe(
      "1 CSA pickup site",
    );
    expect(placeClusterTitle(english, "reuse-repair", 1200)).toBe(
      "1,200 Resourceful PDX organizations",
    );
  });
});
