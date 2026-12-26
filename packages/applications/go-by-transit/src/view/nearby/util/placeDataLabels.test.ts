import i18next from "i18next";
import { createFormatters } from "@overworld/i18n";
import { PLACE_CATEGORIES } from "@overworld/places/catalog";
import { CONTEXT_CATEGORIES } from "@overworld/places/contextOverlays";
import { LINE_OVERLAY_CATEGORIES } from "@overworld/places/lineOverlays";
import {
  contextFeatureName,
  contextFeatureNote,
  dataCoverage,
  placeName,
  placeSiteType,
} from "./placeDataLabels";

describe("names of places their source doesn't name", () => {
  it("come from the catalog with the OpenStreetMap element, and source names stay as they are", () => {
    const unnamed = { id: "osm:public-art:way:123" };
    expect(placeName(i18next.getFixedT("en"), unnamed)).toBe(
      "Artwork with no name (OSM way 123)",
    );
    const pseudo = i18next.getFixedT("en-XA");
    expect(placeName(pseudo, unnamed)).toContain("123");
    expect(placeName(pseudo, unnamed)).not.toMatch(/[A-Za-z]/);
    expect(placeName(pseudo, { ...unnamed, name: "Portland Rose" })).toBe(
      "Portland Rose",
    );
  });
});

describe("source-listed types", () => {
  it("name known OpenStreetMap values from the catalog, and show other values as data", () => {
    const t = i18next.getFixedT("en");
    const { formatList } = createFormatters("en");
    expect(
      placeSiteType(t, formatList, {
        category: "sports-court",
        siteType: "tennis;pickleball",
      }),
    ).toEqual({ text: "Tennis court, Pickleball court", data: false });
    expect(
      placeSiteType(t, formatList, {
        category: "public-art",
        siteType: "street_art",
      }),
    ).toEqual({ text: "Street art", data: false });
    expect(
      placeSiteType(t, formatList, {
        category: "historic-site",
        siteType: "wayside_cross",
      }),
    ).toEqual({ text: "wayside cross", data: true });
    const pseudo = placeSiteType(
      i18next.getFixedT("en-XA"),
      createFormatters("en-XA").formatList,
      { category: "historic-site", siteType: "archaeological_site" },
    );
    expect(pseudo?.data).toBe(false);
    expect(pseudo?.text).not.toMatch(/[A-Za-z]/);
  });

  it("are left out when they only repeat the category", () => {
    const t = i18next.getFixedT("en");
    const { formatList } = createFormatters("en");
    expect(
      placeSiteType(t, formatList, {
        category: "public-art",
        siteType: "artwork",
      }),
    ).toBeUndefined();
    expect(
      placeSiteType(t, formatList, {
        category: "playground",
        siteType: "Playground",
      }),
    ).toBeUndefined();
  });
});

describe("data coverage notes", () => {
  it("come from the catalog for every data set, with dates and numbers in the reader's format", () => {
    const pseudo = i18next.getFixedT("en-XA");
    const formatters = createFormatters("en-XA");
    for (const source of [
      ...PLACE_CATEGORIES,
      ...LINE_OVERLAY_CATEGORIES,
      ...CONTEXT_CATEGORIES,
      "neighborhoods" as const,
    ])
      expect(dataCoverage(pseudo, formatters, source), source).not.toMatch(
        /[A-Za-z]/,
      );
    const t = i18next.getFixedT("en");
    const english = createFormatters("en");
    expect(dataCoverage(t, english, "crossings")).toContain(
      "from the April 2023 data update",
    );
    expect(dataCoverage(t, english, "sidewalks")).toContain(
      "with a 0.000002-degree tolerance, roughly 0.2 m,",
    );
  });
});

describe("context overlay features", () => {
  it("are named and noted from the catalog unless the source names them", () => {
    const pseudo = i18next.getFixedT("en-XA");
    const { formatDate } = createFormatters("en-XA");
    for (const category of CONTEXT_CATEGORIES) {
      const name = contextFeatureName(pseudo, category, {});
      expect(name.data).toBe(false);
      expect(name.text, category).not.toMatch(/[A-Za-z]/);
      expect(
        contextFeatureNote(pseudo, formatDate, category) ?? "",
        category,
      ).not.toMatch(/[A-Za-z]/);
    }
    expect(
      contextFeatureName(pseudo, "street-trees", { name: "Acer rubrum" }),
    ).toEqual({ text: "Acer rubrum", data: true });
    expect(contextFeatureNote(pseudo, formatDate, "sidewalks")).toBeUndefined();
  });
});
